import { Link } from "react-router-dom";
import { ContentLayout } from "./ContentLayout";
import { STORE } from "@/config/store";

const UPDATED = "14 December 2026";

export function ShippingPolicy() {
  return (
    <ContentLayout title="Shipping policy" seoDescription="Shipping charges, dispatch times and tracking for SYN6 Electronics orders across India." updated={UPDATED} draft>
      <h2>Where we ship</h2>
      <p>We ship to serviceable PIN codes across India. Your PIN code is checked at checkout.</p>
      <h2>Shipping charges</h2>
      <ul>
        <li>Free shipping on orders of ₹999 or more after discounts.</li>
        <li>Orders below ₹999 carry a flat shipping fee, shown in your cart and at checkout before you pay.</li>
      </ul>
      <h2>Dispatch and delivery</h2>
      <p>
        Paid orders are packed and handed to our courier partner after payment is confirmed. Delivery time depends on your location and the
        courier. You'll see the expected timeline once your order ships.
      </p>
      <h2>Tracking</h2>
      <p>
        When your order ships we add the courier name and tracking number to your order. Find it in <Link to="/account/orders">My orders</Link> or on the{" "}
        <Link to="/track-order">Track order</Link> page.
      </p>
      <h2>Damaged parcels</h2>
      <p>If the parcel looks damaged on arrival, record a short unboxing video and contact us within 48 hours.</p>
    </ContentLayout>
  );
}

export function ReturnsPolicy() {
  return (
    <ContentLayout title="Return & refund policy" seoDescription="How returns, replacements and refunds work at SYN6 Electronics." updated={UPDATED} draft>
      <h2>Faulty or wrong items</h2>
      <p>
        If a product arrives faulty, damaged or different from what you ordered, contact us within 7 days of delivery with your order number and
        a photo or video of the issue. We'll arrange a replacement or refund once the item is verified.
      </p>
      <h2>Items we can't take back</h2>
      <ul>
        <li>Parts that have been soldered, modified or physically damaged after delivery.</li>
        <li>Parts damaged by wrong wiring, over-voltage or reverse polarity.</li>
        <li>Opened consumables such as solder and heat-shrink.</li>
      </ul>
      <h2>Refunds</h2>
      <p>
        Approved refunds go back to the original payment method through Razorpay. The time for the money to reach your account depends on your
        bank or card issuer.
      </p>
      <h2>Cancellations</h2>
      <p>You can request cancellation before the order ships. Once shipped, it follows the return process above.</p>
      <p>
        Questions? <Link to="/contact">Contact us</Link> or email {STORE.email}.
      </p>
    </ContentLayout>
  );
}

export function PrivacyPolicy() {
  return (
    <ContentLayout title="Privacy policy" seoDescription="How SYN6 Electronics collects, uses and protects your personal data." updated={UPDATED} draft>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: name, email, mobile number and a securely hashed password.</li>
        <li>Order details: shipping address, items ordered and payment status.</li>
        <li>Payment references from Razorpay (order and payment IDs). We never receive or store card numbers, UPI PINs or bank passwords.</li>
        <li>Basic usage analytics, only if analytics is enabled on the site.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To process and deliver orders, provide support, prevent fraud and, if you subscribe, send product updates. We do not sell your data.</p>
      <h2>Who we share it with</h2>
      <p>Only the service providers needed to run the store: the payment gateway (Razorpay), courier partners for delivery, and our hosting provider.</p>
      <h2>Your choices</h2>
      <p>You can update your profile and addresses from My Account, unsubscribe from emails using the link in any email, or ask us to delete your account.</p>
      <h2>Security</h2>
      <p>Passwords are hashed, sessions use secure cookies, and all payment verification happens on our server.</p>
      <p>Contact: {STORE.email}</p>
    </ContentLayout>
  );
}

export function TermsPage() {
  return (
    <ContentLayout title="Terms & conditions" seoDescription="Terms of use and sale for SYN6 Electronics." updated={UPDATED} draft>
      <h2>Using this site</h2>
      <p>By using this site and placing orders you agree to these terms. You're responsible for keeping your account credentials secure.</p>
      <h2>Products and information</h2>
      <p>
        We work to keep product information accurate. Specifications are drawn from manufacturer data and may vary between production batches.
        Electronic parts should be used by people who understand the electrical risks involved. Mains-voltage work must be done by a qualified person.
      </p>
      <h2>Prices and orders</h2>
      <p>
        Prices are in Indian Rupees and include GST. An order is confirmed only when payment is verified. If a price or stock error occurs, we may
        cancel the order and refund any amount paid in full.
      </p>
      <h2>Liability</h2>
      <p>To the extent allowed by law, our liability for any order is limited to the amount paid for that order.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India.</p>
    </ContentLayout>
  );
}
