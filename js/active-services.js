// CLIENT SIDE: js/active-services.js - Manages client's active services
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, query, where, onSnapshot, updateDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("✅ CLIENT: active-services.js loaded");

const activeBookingsList = document.getElementById('activeBookingsList');
const completedBookingsList = document.getElementById('completedBookingsList');
const cancelledBookingsList = document.getElementById('cancelledBookingsList');

// Stats elements
const totalBookingsElement = document.getElementById('totalBookings');
const activeBookingsElement = document.getElementById('activeBookings');
const completedBookingsElement = document.getElementById('completedBookings');
const pendingBookingsElement = document.getElementById('pendingBookings');

let currentClientId = null;

// Check authentication and load bookings
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentClientId = user.uid;
        console.log("🔑 CLIENT: User logged in - ID:", currentClientId);
        setupRealTimeListener();
    } else {
        console.log("❌ CLIENT: User not logged in");
        showLoginPrompt();
    }
});

// Real-time listener for client's bookings
function setupRealTimeListener() {
    console.log("📡 CLIENT: Setting up real-time listener for client's bookings...");
    
    const q = query(collection(db, "bookings"), where("clientId", "==", currentClientId));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        console.log("🔄 CLIENT: Received client's bookings snapshot - Size:", snapshot.size);
        
        const bookings = [];
        snapshot.forEach((doc) => {
            const booking = { id: doc.id, ...doc.data() };
            bookings.push(booking);
        });
        
        console.log("📋 CLIENT: All client bookings:", bookings);
        
        // Sort bookings by creation date (newest first)
        bookings.sort((a, b) => {
            const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
            const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
            return dateB - dateA;
        });
        
        updateStats(bookings);
        displayBookings(bookings);
        
    }, (error) => {
        console.error("💥 CLIENT: Error listening to bookings:", error);
        showError("Error loading your services. Please refresh the page.");
    });
}

// Update statistics
function updateStats(bookings) {
    const total = bookings.length;
    const active = bookings.filter(b => b.status === 'accepted').length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    const pending = bookings.filter(b => b.status === 'pending').length;
    
    if (totalBookingsElement) totalBookingsElement.textContent = total;
    if (activeBookingsElement) activeBookingsElement.textContent = active;
    if (completedBookingsElement) completedBookingsElement.textContent = completed;
    if (pendingBookingsElement) pendingBookingsElement.textContent = pending;
    
    console.log("📈 CLIENT: Stats updated - Total:", total, "Active:", active, "Completed:", completed, "Pending:", pending);
}

// Display bookings in appropriate sections
function displayBookings(bookings) {
    const activeBookings = bookings.filter(b => b.status === 'pending' || b.status === 'accepted');
    const completedBookings = bookings.filter(b => b.status === 'completed');
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled');
    
    displayActiveBookings(activeBookings);
    displayCompletedBookings(completedBookings);
    displayCancelledBookings(cancelledBookings);
}

// Display active and pending bookings
function displayActiveBookings(bookings) {
    if (!activeBookingsList) return;
    
    if (bookings.length === 0) {
        activeBookingsList.innerHTML = `
            <div class="no-bookings">
                <div class="no-bookings-icon">🔍</div>
                <h3>No Active Services</h3>
                <p>You don't have any active or pending services at the moment.</p>
                <button class="btn-primary" onclick="window.location.href='services.html'" style="margin-top: 1rem;">
                    Book a Service
                </button>
            </div>
        `;
        return;
    }
    
    activeBookingsList.innerHTML = bookings.map(booking => `
        <div class="booking-card">
            <div class="booking-header">
                <span class="booking-id">#${booking.bookingId}</span>
                <span class="booking-status status-${booking.status}">${booking.status.toUpperCase()}</span>
            </div>
            
            <div class="worker-info">
                <div class="worker-name">${booking.workerName}</div>
                <div class="detail-value">${booking.workerProfession}</div>
            </div>
            
            <div class="booking-details">
                <div class="booking-detail">
                    <span class="detail-label">Service Date:</span>
                    <span class="detail-value">${formatDate(booking.serviceDate)} at ${booking.serviceTime}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Service Address:</span>
                    <span class="detail-value">${booking.serviceAddress}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Work Description:</span>
                    <span class="detail-value">${booking.problemDescription}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Booked On:</span>
                    <span class="detail-value">${formatDate(booking.createdAt?.toDate())}</span>
                </div>
            </div>
            
            <div class="action-buttons">
                ${booking.status === 'pending' ? `
                    <span style="color: #856404; font-size: 0.9rem;">
                        ⏳ Waiting for worker confirmation
                    </span>
                ` : ''}
                
                ${booking.status === 'accepted' ? `
                    <span style="color: #0c5460; font-size: 0.9rem;">
                        ✅ Worker has accepted your booking
                    </span>
                ` : ''}
                
                <button class="btn-outline" onclick="contactWorker('${booking.workerName}', '${booking.clientPhone}')">
                    📞 Contact Worker
                </button>
                
                ${booking.status === 'pending' ? `
                    <button class="btn-secondary" onclick="cancelBooking('${booking.id}')">
                        Cancel Booking
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Display completed bookings
function displayCompletedBookings(bookings) {
    if (!completedBookingsList) return;
    
    if (bookings.length === 0) {
        completedBookingsList.innerHTML = `
            <div class="no-bookings">
                <div class="no-bookings-icon">⭐</div>
                <h3>No Completed Services</h3>
                <p>You haven't completed any services yet.</p>
            </div>
        `;
        return;
    }
    
    completedBookingsList.innerHTML = bookings.map(booking => `
        <div class="booking-card">
            <div class="booking-header">
                <span class="booking-id">#${booking.bookingId}</span>
                <span class="booking-status status-completed">COMPLETED</span>
            </div>
            
            <div class="worker-info">
                <div class="worker-name">${booking.workerName}</div>
                <div class="detail-value">${booking.workerProfession}</div>
            </div>
            
            <div class="booking-details">
                <div class="booking-detail">
                    <span class="detail-label">Service Date:</span>
                    <span class="detail-value">${formatDate(booking.serviceDate)}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Work Description:</span>
                    <span class="detail-value">${booking.problemDescription}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Completed On:</span>
                    <span class="detail-value">${formatDate(booking.updatedAt?.toDate())}</span>
                </div>
            </div>
            
            <div class="action-buttons">
                <button class="btn-outline" onclick="rateService('${booking.id}', '${booking.workerName}')">
                    ⭐ Rate Service
                </button>
                <button class="btn-secondary" onclick="bookAgain('${booking.workerName}', '${booking.workerProfession}', '${booking.workerId}')">
                    🔄 Book Again
                </button>
            </div>
        </div>
    `).join('');
}

// Display cancelled bookings
function displayCancelledBookings(bookings) {
    if (!cancelledBookingsList) return;
    
    if (bookings.length === 0) {
        cancelledBookingsList.innerHTML = `
            <div class="no-bookings">
                <div class="no-bookings-icon">📝</div>
                <h3>No Cancelled Services</h3>
                <p>You haven't cancelled any services yet.</p>
            </div>
        `;
        return;
    }
    
    cancelledBookingsList.innerHTML = bookings.map(booking => `
        <div class="booking-card">
            <div class="booking-header">
                <span class="booking-id">#${booking.bookingId}</span>
                <span class="booking-status status-cancelled">CANCELLED</span>
            </div>
            
            <div class="booking-details">
                <div class="booking-detail">
                    <span class="detail-label">Worker:</span>
                    <span class="detail-value">${booking.workerName} - ${booking.workerProfession}</span>
                </div>
                <div class="booking-detail">
                    <span class="detail-label">Cancelled On:</span>
                    <span class="detail-value">${formatDate(booking.updatedAt?.toDate())}</span>
                </div>
            </div>
            
            <div class="action-buttons">
                <button class="btn-secondary" onclick="bookAgain('${booking.workerName}', '${booking.workerProfession}', '${booking.workerId}')">
                    🔄 Book Again
                </button>
            </div>
        </div>
    `).join('');
}

// Global functions for button actions
window.contactWorker = function(workerName, clientPhone) {
    alert(`Contact ${workerName}\n\nYour phone number: ${clientPhone}\n\nThe worker will contact you on this number.`);
}

window.cancelBooking = async function(bookingId) {
    if (!confirm("Are you sure you want to cancel this booking?")) {
        return;
    }

    try {
        const bookingRef = doc(db, "bookings", bookingId);
        await updateDoc(bookingRef, {
            status: 'cancelled',
            updatedAt: new Date()
        });
        
        alert("✅ Booking cancelled successfully!");
    } catch (error) {
        console.error("Error cancelling booking:", error);
        alert("❌ Error cancelling booking. Please try again.");
    }
}

window.rateService = function(bookingId, workerName) {
    alert(`Rate ${workerName}\n\nRating feature coming soon!`);
}

window.bookAgain = function(workerName, workerProfession, workerId) {
    const url = `booking.html?workerName=${encodeURIComponent(workerName)}&workerProfession=${encodeURIComponent(workerProfession)}&workerId=${workerId}`;
    window.location.href = url;
}

// Utility functions
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    
    try {
        const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch (error) {
        return 'Invalid Date';
    }
}

function showLoginPrompt() {
    const container = document.querySelector('.active-services-container');
    if (container) {
        container.innerHTML = `
            <div class="no-bookings" style="text-align: center; padding: 4rem 2rem;">
                <div class="no-bookings-icon">🔒</div>
                <h3>Login Required</h3>
                <p>Please login to view your active services.</p>
                <button class="btn-primary" onclick="window.location.href='login.html'" style="margin-top: 1rem;">
                    Login Now
                </button>
            </div>
        `;
    }
}

function showError(message) {
    const container = document.querySelector('.active-services-container');
    if (container) {
        container.innerHTML = `
            <div class="no-bookings" style="text-align: center; padding: 4rem 2rem;">
                <div class="no-bookings-icon">⚠️</div>
                <h3>Something went wrong</h3>
                <p>${message}</p>
                <button class="btn-primary" onclick="window.location.reload()" style="margin-top: 1rem;">
                    Try Again
                </button>
            </div>
        `;
    }
}

console.log("✅ CLIENT: active-services.js initialization complete");