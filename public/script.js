const payBtn = document.getElementById('payBtn');
const message = document.getElementById('message');

payBtn.addEventListener('click', async () => {

    try {
        message.innerText = 'Creating order...';
        payBtn.disabled = true;

        //Create order
        const response = await fetch('/create-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message);
        }

        const order = data.order;

        const keyResponse = await fetch('/get-key');
        const keyData = await keyResponse.json()

        if (!response.ok) {
            throw new Error('Error occured in fetching key value');
        }


        //Razorpay Checkout options
        const options = {
            key: keyData.key,
            amount: order.amount,
            currency: order.currency,
            name: 'My Store',
            description: 'Product payment',
            order_id: order.id,

            handler: async function (response) {

                //verify payment
                const verifyResponse = await fetch('/verify-payment', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify(response)
                });

                const result = await verifyResponse.json();

                if (verifyResponse.ok && result.success) {
                    message.innerText = 'Payment Successful';
                } else {
                    message.innerText = 'Payment verification failed!'
                }
            },

            modal: {
                ondismiss: function () {
                    message.innerText = 'Payment window closed.';
                }
            },

            theme: {
                color: '#3399cc'
            }
        };

        const paymentObject = new Razorpay(options);

        paymentObject.on('payment.failed', function (response) {
            message.innerText = response.error.description;
        })

        paymentObject.open();


    } catch (error) {
        message.innerText = error.message;
    } finally {
        payBtn.disabled = false;
    }
})