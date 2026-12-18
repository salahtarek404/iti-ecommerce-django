// Get the cart from the browser (saved by the Add to Cart buttons)
let cart = JSON.parse(localStorage.getItem('cart'));

// Sample products so the page works before the product page is connected
if (cart === null) {
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Customer information (filled in at checkout)
let customer = null;

// Save the cart in the browser
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// Show the cart items, quantities and totals
function showCart() {
    const cartItems = document.getElementById('cart-items');
    cartItems.innerHTML = '';

    let total = 0;
    let count = 0;

    cart.forEach(item => {
        total = total + item.price * item.qty;
        count = count + item.qty;

        const div = document.createElement('div');
        div.className = 'cart-item';

        const image = document.createElement('img');
        image.src = item.image;
        image.alt = item.name;
        div.appendChild(image);

        const details = document.createElement('div');
        const name = document.createElement('h3');
        name.textContent = item.name;
        details.appendChild(name);

        const unitPrice = document.createElement('p');
        unitPrice.className = 'unit-price';
        unitPrice.textContent = '$' + item.price.toFixed(2) + ' each';
        details.appendChild(unitPrice);

        const removeButton = document.createElement('button');
        removeButton.className = 'remove-btn';
        removeButton.textContent = 'Remove';
        details.appendChild(removeButton);
        div.appendChild(details);

        const itemRight = document.createElement('div');
        itemRight.className = 'item-right';

        const price = document.createElement('p');
        price.className = 'price';
        price.textContent = '$' + (item.price * item.qty).toFixed(2);
        itemRight.appendChild(price);

        const quantityControls = document.createElement('div');
        quantityControls.className = 'quantity-controls';
        const decreaseButton = document.createElement('button');
        decreaseButton.className = 'decrease';
        decreaseButton.textContent = '-';
        const quantity = document.createElement('span');
        quantity.textContent = item.qty;
        const increaseButton = document.createElement('button');
        increaseButton.className = 'increase';
        increaseButton.textContent = '+';
        quantityControls.appendChild(decreaseButton);
        quantityControls.appendChild(quantity);
        quantityControls.appendChild(increaseButton);
        itemRight.appendChild(quantityControls);
        div.appendChild(itemRight);
        cartItems.appendChild(div);

        // Increase quantity
        increaseButton.addEventListener('click', () => {
            item.qty = item.qty + 1;
            saveCart();
            showCart();
        });

        // Decrease quantity (remove the item if it reaches 0)
        decreaseButton.addEventListener('click', () => {
            if (item.qty > 1) {
                item.qty = item.qty - 1;
            } else {
                cart = cart.filter(product => product.id !== item.id);
            }
            saveCart();
            showCart();
        });

        // Remove from cart
        removeButton.addEventListener('click', () => {
            cart = cart.filter(product => product.id !== item.id);
            saveCart();
            showCart();
        });
    });

    // Update totals
    document.getElementById('cart-count').textContent = count;
    document.getElementById('summary-count').textContent = count;
    document.getElementById('summary-subtotal').textContent = '$' + total.toFixed(2);
    document.getElementById('summary-total').textContent = '$' + total.toFixed(2);

    // Show the empty message if there are no items
    if (cart.length === 0) {
        document.getElementById('empty-cart').hidden = false;
        document.getElementById('cart-content').hidden = true;
        document.getElementById('checkout').hidden = true;
    } else {
        document.getElementById('empty-cart').hidden = true;
        document.getElementById('cart-content').hidden = false;
    }
}

// Proceed to checkout button
document.getElementById('checkout-btn').addEventListener('click', () => {
    document.getElementById('checkout').hidden = false;
    document.getElementById('checkout').scrollIntoView({ behavior: 'smooth' });
});

// Checkout form validation and order summary
document.getElementById('checkout-form').addEventListener('submit', function (e) {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();
    let valid = true;

    // Name is required
    if (name === '') {
        document.getElementById('name-error').textContent = 'Name is required.';
        valid = false;
    } else {
        document.getElementById('name-error').textContent = '';
    }

    // Phone must contain only numbers (if entered)
    if (phone !== '' && isNaN(phone.replace('+', ''))) {
        document.getElementById('phone-error').textContent = 'Enter a valid phone number.';
        valid = false;
    } else {
        document.getElementById('phone-error').textContent = '';
    }

    // Address is required
    if (address === '') {
        document.getElementById('address-error').textContent = 'Please enter your address.';
        valid = false;
    } else {
        document.getElementById('address-error').textContent = '';
    }

    if (valid === false) {
        return;
    }

    customer = { name: name, phone: phone, address: address };

    // Show the order summary
    let total = 0;
    const reviewItems = document.getElementById('review-items');
    reviewItems.innerHTML = '';
    cart.forEach(item => {
        total = total + item.price * item.qty;
        const li = document.createElement('li');
        const itemName = document.createElement('span');
        itemName.textContent = item.name + ' x ' + item.qty;
        const itemPrice = document.createElement('span');
        itemPrice.textContent = '$' + (item.price * item.qty).toFixed(2);
        li.appendChild(itemName);
        li.appendChild(itemPrice);
        reviewItems.appendChild(li);
    });

    const customerReview = document.getElementById('review-customer');
    customerReview.textContent = customer.name + ' - ' + customer.phone + ' - ' + customer.address;
    document.getElementById('review-total').textContent = '$' + total.toFixed(2);
    document.getElementById('review-box').hidden = false;
    document.getElementById('review-box').scrollIntoView({ behavior: 'smooth' });
});

// Confirm the order
document.getElementById('confirm-btn').addEventListener('click', () => {
    let total = 0;
    cart.forEach(item => {
        total = total + item.price * item.qty;
    });

    // Populate the hidden inputs in the standard HTML form
    document.getElementById('cart_data').value = JSON.stringify(cart);
    document.getElementById('total_price').value = total.toFixed(2);

    // Submit the form normally to Django
    document.getElementById('checkout-form').submit();
});

// Show the cart when the page loads
showCart();

// Keep the cart open if Django sends the customer back with an error.
if (document.getElementById('checkout-error') && cart.length > 0) {
    document.getElementById('checkout').hidden = false;
}
