import json
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render

from .models import ContactMessage, Product, Order, OrderItem

def home(request):
    products = Product.objects.all()
    return render(request, 'store/home.html', {'products': products})

def about(request):
    return render(request, 'store/about.html')

def contact(request):
    if request.method == 'POST':
        first_name = request.POST.get('firstName', '').strip()
        last_name = request.POST.get('lastName', '').strip()
        email = request.POST.get('email', '').strip()
        phone = request.POST.get('phone', '').strip()
        message = request.POST.get('message', '').strip()

        error = None
        if not first_name or not last_name or not message:
            error = 'Please fill in your name and message.'
        elif len(message) > 300:
            error = 'Please keep your message under 300 characters.'
        else:
            try:
                validate_email(email)
            except ValidationError:
                error = 'Please enter a valid email address.'

        if error:
            return render(request, 'store/contectus.html', {'contact_error': error})

        ContactMessage.objects.create(
            name=first_name + ' ' + last_name,
            email=email,
            phone=phone,
            message=message
        )
        return render(request, 'store/contectus.html', {'contact_success': True})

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
    
    return redirect('cart')
