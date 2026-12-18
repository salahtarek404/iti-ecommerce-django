from decimal import Decimal
from django.db import transaction
from django.shortcuts import get_object_or_404, render
from .models import Product, Order, OrderItem
import json

def home(request):
    return render(request, 'store/home.html')

def about(request):
    return render(request, 'store/about.html')

def contact(request):
    return render(request, 'store/contectus.html')

def product_list(request):
    products = Product.objects.all()
    # Get a list of unique categories to pass to the template
    categories = Product.objects.values_list('category', flat=True).distinct()
    
    return render(request, 'store/product.html', {
        'products': products,
        'categories': categories
    })

def product_detail(request, pk):
    product = get_object_or_404(Product, id=pk)
    return render(request, 'store/product-details.html', {'product': product})

def cart(request):
    return render(request, 'store/cart.html')

def checkout(request):
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        phone = request.POST.get('phone', '').strip()
        address = request.POST.get('address', '').strip()

        try:
            cart_items = json.loads(request.POST.get('cart_data', ''))
        except (TypeError, ValueError):
            cart_items = None

        error = None
        products_in_order = []
        total = Decimal('0.00')

        if not name or not address:
            error = 'Please enter your name and address.'
        elif not isinstance(cart_items, list) or not cart_items:
            error = 'Your cart is empty or could not be read. Please try again.'

        if not error:
            for item in cart_items:
                if not isinstance(item, dict):
                    error = 'One of the cart items is not valid. Please try again.'
                    break

                try:
                    product_id = int(item.get('id'))
                    quantity = int(item.get('qty'))
                except (TypeError, ValueError):
                    error = 'One of the cart items is not valid. Please try again.'
                    break

                if quantity < 1 or quantity > 99:
                    error = 'Please choose a valid quantity for each product.'
                    break

                product = Product.objects.filter(id=product_id).first()
                if product is None:
                    error = 'A product in your cart is no longer available.'
                    break

                products_in_order.append((product, quantity))
                total += product.price * quantity

        if error:
            return render(request, 'store/cart.html', {'checkout_error': error})

        # Use the product prices saved in the database, not prices from the browser.
        with transaction.atomic():
            order = Order.objects.create(
                customer_name=name,
                phone=phone,
                address=address,
                total_price=total
            )

            for product, quantity in products_in_order:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=quantity,
                    price=product.price
                )

        return render(request, 'store/success.html', {
            'order': order
        })
    
    return render(request, 'store/checkout.html')
