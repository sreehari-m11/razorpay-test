import express from 'express';
import crypto from 'crypto';
import dotenv from 'dotenv';

import razorpay from './config/razorpay.js';

dotenv.config();
const app = express();

app.use(express.json());
app.use(express.static('public'));

const orders = new Map();


//create Razorpay order
app.post('/create-order', async (req, res) => {
    try {
        const options = {
            amount: 50000,
            currency: 'INR',
            receipt: `receipt_${Date.now()}`
        }
        const order = await razorpay.orders.create(options);
        orders.set(order.id, {
            amount: order.amount,
            currency: order.currency
        });
        res.status(200).json({
            success: true,
            order
        })
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: "Order creation failed"
        })
    }
})


//Verify payment
app.post('/verify-payment', (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
        if (typeof razorpay_order_id !== 'string' || typeof razorpay_payment_id !== 'string' || typeof razorpay_signature !== 'string') {
            return res.status(400).json({
                success: false,
                message: "Invalid payment details"
            })
        }

        //generate signature using HMAC SHA256
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto.createHmac(
            'sha256',
            process.env.RAZORPAY_KEY_SECRET
        ).update(body).digest('hex');

        //compare signature
        const received = Buffer.from(razorpay_signature, 'hex');
        const expected = Buffer.from(expectedSignature, 'hex');

        const isValid = received.length === expected.length &&
            crypto.timingSafeEqual(received, expected);

        if (!isValid) {
            return res.status(400).json({
                success: false,
                message: "Payment verification failed"
            })
        }
        orders.delete(razorpay_order_id);
        return res.status(200).json({
            success: true,
            message: "Payment successful",
            paymentId: razorpay_payment_id
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Payment verification error"
        })
    }
})

app.get('/get-key', (req, res) => {
    const razorpayKeyId = process.env.RAZORPAY_KEY_ID
    res.json({
        key: razorpayKeyId
    })
})

app.listen(process.env.PORT, () => {
    console.log(`Server is running on http://localhost:${process.env.PORT}`)
})