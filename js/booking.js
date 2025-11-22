// js/booking.js - Updated with partner phone number and price negotiation
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, addDoc, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("✅ booking.js loaded");

// Get URL parameters
const urlParams = new URLSearchParams(window.location.search);
const workerName = urlParams.get('workerName');
const workerProfession = urlParams.get('workerProfession');
const workerId = urlParams.get('workerId');
const workerPrice = urlParams.get('workerPrice');
const workerPhone = urlParams.get('workerPhone');

console.log("📋 URL Parameters:", {
    workerName: workerName,
    workerProfession: workerProfession,
    workerId: workerId,
    workerPrice: workerPrice,
    workerPhone: workerPhone
});

const workerInfo = document.getElementById('workerInfo');
const bookingForm = document.getElementById('bookingForm');

// Set minimum date to today
const dateInput = document.getElementById('date');
if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
}

// Display worker information with phone number
async function displayWorkerInfo() {
    console.log("🔄 Displaying worker info...");

    if (workerName && workerProfession) {
        let partnerPhone = workerPhone;
        let partnerPrice = workerPrice;

        // If phone not in URL but workerId exists, try to fetch from Firestore
        if (!partnerPhone && workerId) {
            try {
                const partnerDoc = await getDoc(doc(db, "users", workerId));
                if (partnerDoc.exists()) {
                    const partnerData = partnerDoc.data();
                    partnerPhone = partnerData.phone || partnerPhone;
                    partnerPrice = partnerData.servicePrice || partnerPrice;
                    console.log("📞 Fetched partner data:", { phone: partnerPhone, price: partnerPrice });
                }
            } catch (error) {
                console.error("❌ Error fetching partner data:", error);
            }
        }

        workerInfo.innerHTML = `
            <div class="worker-info">
                <h3>Booking: ${workerProfession}</h3>
                <p><strong>Partner:</strong> ${workerName}</p>
                <p><strong>Service:</strong> ${workerProfession}</p>
                ${workerId ? `<p><strong>Partner ID:</strong> ${workerId}</p>` : ''}
                
                ${partnerPrice ? `
                    <div class="price-display">
                        💰 Estimated Maximum Service Charges: ₹${partnerPrice}
                    </div>
                ` : ''}
                
                ${partnerPhone ? `
                    <div class="partner-contact">
                        <p><strong>📞 Partner Contact:</strong> ${partnerPhone}</p>
                        <a href="tel:${partnerPhone}" class="call-button">
                            📞 Call Partner for Price Negotiation
                        </a>
                        <p style="font-size: 12px; color: #666; margin-top: 8px;">
                            <em>Call to discuss final price, timing, and work details before booking confirmation</em>
                        </p>
                    </div>
                ` : `
                    <div style="background: #fff3cd; padding: 10px; border-radius: 6px; margin-top: 10px;">
                        <p style="margin: 0; color: #856404; font-size: 14px;">
                            <strong>Note:</strong> Partner's contact details will be shared after booking confirmation
                        </p>
                    </div>
                `}
            </div>
        `;
        console.log("✅ Worker info displayed with contact details");
    } else {
        workerInfo.innerHTML = `
            <div class="no-worker">
                <p>No partner selected. <a href="services.html">Please choose a partner from services page</a></p>
            </div>
        `;
        console.log("❌ No worker info found in URL");
    }
}

// Call this function immediately
displayWorkerInfo();

// Check authentication and handle form submission
onAuthStateChanged(auth, (user) => {
    console.log("🔐 Auth state changed:", user ? "User logged in" : "No user");

    if (user) {
        // Prefill user information if available
        const clientEmail = document.getElementById('clientEmail');
        const clientName = document.getElementById('clientName');
        const clientPhone = document.getElementById('clientPhone');

        if (clientEmail) clientEmail.value = user.email || '';

        // If user has display name, use it
        if (clientName && user.displayName) {
            clientName.value = user.displayName;
        }

        // Try to get user phone from profile
        if (clientPhone && !clientPhone.value) {
            getUserPhoneNumber(user.uid).then(phone => {
                if (phone) {
                    clientPhone.value = phone;
                }
            });
        }

        console.log("✅ User info prefilled");
    }
});

// Get user's phone number from Firestore
async function getUserPhoneNumber(userId) {
    try {
        const userDoc = await getDoc(doc(db, "users", userId));
        if (userDoc.exists()) {
            return userDoc.data().phone || null;
        }
    } catch (error) {
        console.error("Error fetching user phone:", error);
    }
    return null;
}

// Form submission with price negotiation option
if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        console.log("📝 Form submitted");

        const user = auth.currentUser;
        if (!user) {
            alert("Please login to book a service");
            window.location.href = "login.html";
            return;
        }

        if (!workerName || !workerProfession) {
            alert("Please select a partner from the services page first");
            window.location.href = "services.html";
            return;
        }

        // Get negotiated price if any
        const negotiatedPrice = document.getElementById('negotiatedPrice') ?
            document.getElementById('negotiatedPrice').value : null;

        const bookingData = {
            // Client Information
            clientId: user.uid,
            clientName: document.getElementById('clientName').value,
            clientPhone: document.getElementById('clientPhone').value,
            clientEmail: document.getElementById('clientEmail').value,

            // Worker Information
            workerName: workerName,
            workerProfession: workerProfession,
            workerId: workerId,
            workerPhone: workerPhone,

            // Service Details
            serviceAddress: document.getElementById('location').value,
            serviceDate: document.getElementById('date').value,
            serviceTime: document.getElementById('time').value,
            problemDescription: document.getElementById('details').value,

            // Pricing Information
            estimatedPrice: workerPrice || null,
            negotiatedPrice: negotiatedPrice || null,
            finalPrice: negotiatedPrice || workerPrice || null,

            // Booking Metadata
            status: 'pending',
            bookingType: negotiatedPrice ? 'price_negotiated' : 'standard',
            createdAt: new Date(),
            bookingId: generateBookingId(),
            priceNegotiated: !!negotiatedPrice
        };

        console.log("💾 Saving booking:", bookingData);

        try {
            // Show confirmation with partner contact info
            let confirmationMessage = `✅ Booking Confirmed!\n\nBooking ID: ${bookingData.bookingId}\nPartner: ${workerName}\nService: ${workerProfession}`;

            if (negotiatedPrice) {
                confirmationMessage += `\nNegotiated Price: ₹${negotiatedPrice}`;
            } else if (workerPrice) {
                confirmationMessage += `\nEstimated Price: ₹${workerPrice}`;
            }

            if (workerPhone) {
                confirmationMessage += `\n\n📞 Partner Contact: ${workerPhone}\nYou can call to confirm timing and details.`;
            } else {
                confirmationMessage += `\n\nPartner will contact you shortly to confirm details.`;
            }

            if (confirm(confirmationMessage + "\n\nClick OK to confirm booking.")) {
                // Save booking to Firestore
                const docRef = await addDoc(collection(db, "bookings"), bookingData);
                console.log("✅ Booking saved with ID:", docRef.id);

                alert(`🎉 Booking Successful!\n\nBooking ID: ${bookingData.bookingId}\nWe have notified ${workerName}. ${workerPhone ? 'You can call them directly to coordinate.' : 'They will contact you shortly.'}`);

                // Redirect to active services page
                window.location.href = "active-services.html";
            }

        } catch (error) {
            console.error("❌ Error creating booking:", error);
            alert("❌ Booking failed. Please try again.\nError: " + error.message);
        }
    });
} else {
    console.error("❌ Booking form not found!");
}

// Generate unique booking ID
function generateBookingId() {
    return 'BK' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// Add price negotiation field dynamically
function addPriceNegotiationField() {
    if (workerPrice && !document.getElementById('negotiatedPrice')) {
        const priceNegotiationSection = document.createElement('div');
        priceNegotiationSection.style.background = '#f8f9fa';
        priceNegotiationSection.style.padding = '15px';
        priceNegotiationSection.style.borderRadius = '8px';
        priceNegotiationSection.style.margin = '15px 0';
        priceNegotiationSection.style.border = '1px solid #dee2e6';

        priceNegotiationSection.innerHTML = `
            <h4 style="margin: 0 0 10px 0; color: #495057;">💬 Price Negotiation</h4>
            <p style="margin: 0 0 10px 0; font-size: 14px; color: #6c757d;">
                If you've negotiated a different price with the partner, enter it below:
            </p>
            <div style="display: flex; gap: 10px; align-items: center;">
                <label for="negotiatedPrice" style="margin: 0; font-weight: 600;">Final Agreed Price (₹):</label>
                <input type="number" 
                       id="negotiatedPrice" 
                       placeholder="${workerPrice}"
                       min="50" 
                       max="10000"
                       style="padding: 8px; border: 1px solid #ced4da; border-radius: 4px; width: 120px;">
            </div>
            <p style="margin: 8px 0 0 0; font-size: 12px; color: #6c757d;">
                Leave empty to use estimated price
            </p>
        `;

        // Insert before the submit button
        const submitButton = bookingForm.querySelector('button[type="submit"]');
        bookingForm.insertBefore(priceNegotiationSection, submitButton);
    }
}

// Initialize price negotiation field when page loads
document.addEventListener('DOMContentLoaded', function () {
    addPriceNegotiationField();
});