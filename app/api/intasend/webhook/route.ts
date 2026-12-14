import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getHoliday20Promo } from '@/lib/holiday-promo'

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json()
    
    const state = payload.state || payload.status
    const challenge = payload.challenge
    
    if (challenge) {
      return NextResponse.json({ challenge })
    }

    if (state === 'COMPLETE' || state === 'SUCCESSFUL' || payload.event === 'CHARGE_COMPLETED') {
      const invoiceId = payload.invoice_id || payload.id
      const amount = Number(payload.value || payload.amount || 0)
      const email = payload.email || payload.customer?.email
      const phone = payload.phone_number || payload.customer?.phone_number
      const holidayPromo = getHoliday20Promo(new Date())

      console.log(`[IntaSend Webhook] Payment verified for Invoice ${invoiceId}. Amount: KES ${amount}`)

      const supabase = await createClient()

      const { data: existingOrder } = await supabase
        .from('orders')
        .select('id')
        .eq('payment_reference', String(invoiceId))
        .single()

      if (existingOrder) {
        console.log(`[IntaSend Webhook] Order for Invoice ${invoiceId} already processed. Skipping.`)
        return NextResponse.json({ received: true, status: 'already_processed' })
      }

      let cartQuery = supabase.from('abandoned_carts').select('*').eq('status', 'abandoned')
      if (email) {
        cartQuery = cartQuery.eq('email', email)
      } else if (phone) {
        cartQuery = cartQuery.eq('phone', phone)
      }
      
      const { data: abandonedCarts } = await cartQuery.order('last_active', { ascending: false }).limit(1)
      const matchedCart = abandonedCarts && abandonedCarts.length > 0 ? abandonedCarts[0] : null

      if (!matchedCart) {
        console.error(`[IntaSend Webhook] CRITICAL: Paid transaction ${invoiceId} has no matching abandoned cart for ${email || phone}.`)
        return NextResponse.json({ received: true, warning: 'no_matching_cart' })
      }

      const orderNumber = `ZC-${Date.now().toString().slice(-6)}`

      const { data: newOrder, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: null,
          status: 'processing',
          subtotal: amount,
          shipping: 0,
          tax: 0,
          total: amount,
          currency: 'KES',
          payment_status: 'paid',
          payment_reference: String(invoiceId),
          shipping_address: {
            first_name: matchedCart.first_name,
            last_name: matchedCart.last_name,
            email: matchedCart.email,
            phone: matchedCart.phone,
            region: matchedCart.shipping_region
          }
        })
        .select('id')
        .single()

      if (orderError) {
        console.error('[IntaSend Webhook] Order creation failed:', orderError)
        throw orderError
      }

      const items = Array.isArray(matchedCart.items) 
        ? matchedCart.items 
        : (typeof matchedCart.items === 'string' ? JSON.parse(matchedCart.items) : [])

      if (newOrder && items.length > 0) {
        const orderItems = items.map((item: any) => {
          const variantData = item.attributes || item.variant || item.options
          const baseVariantLabel = variantData ? Object.values(variantData).join(" / ") : "Standard"
          const rawUnitPrice = Number(item.product?.price || item.price || 0)
          const effectiveUnitPrice = holidayPromo.isActive
            ? Math.round(rawUnitPrice * (1 - holidayPromo.discountRate))
            : rawUnitPrice

          return {
            order_id: newOrder.id,
            product_id: item.product?.id || item.product_id,
            product_variant_id: item.id || item.variant_id,
            quantity: Number(item.quantity || 1),
            price: effectiveUnitPrice,
            product_name: item.product?.name || item.name || 'Unknown Apparel',
            variant_name: holidayPromo.isActive
              ? `${baseVariantLabel} (20% Holiday Off)`
              : baseVariantLabel
          }
        })

        await supabase.from('order_items').insert(orderItems)

        for (const item of items) {
          if (item.id) {
            await supabase.rpc('decrement_stock', {
              p_variant_id: item.id,
              p_quantity: Number(item.quantity || 1)
            })
          }
        }
      }

      await supabase
        .from('abandoned_carts')
        .update({ status: 'converted', last_active: new Date().toISOString() })
        .eq('session_id', matchedCart.session_id)

      console.log(`[IntaSend Webhook] Successfully converted cart ${matchedCart.session_id} to Order ${orderNumber}!`)

      try {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zapatoscave.com'
        
        await fetch(`${siteUrl}/api/meta-capi`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderReference: orderNumber,
            email: matchedCart.email || email,
            phone: matchedCart.phone || phone,
            totalAmount: amount,
            eventName: 'Purchase'
          })
        })
        console.log(`[IntaSend Webhook] Meta CAPI Purchase event triggered for ${orderNumber}`)
      } catch (capiError: any) {
        console.error('[IntaSend Webhook] Meta CAPI Trigger Error:', capiError.message)
      }

      return NextResponse.json({ success: true, order_number: orderNumber })
    }

    return NextResponse.json({ received: true, ignored_state: state })

  } catch (error: any) {
    console.error('[IntaSend Webhook] Fatal Handler Error:', error.message)
    return NextResponse.json({ error: 'Internal Webhook Error' }, { status: 500 })
  }
}