// js/services.js - Debug Version
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

console.log("✅ services.js loaded");

// Check if required elements exist
const grid = document.getElementById('serviceGrid');
const categoryFilter = document.getElementById('categoryFilter');
const ratingFilter = document.getElementById('ratingFilter');
const locationFilter = document.getElementById('locationFilter');

console.log("Elements found:", {
    grid: !!grid,
    categoryFilter: !!categoryFilter,
    ratingFilter: !!ratingFilter,
    locationFilter: !!locationFilter
});

if (!grid) {
    console.error("❌ serviceGrid element not found!");
}

let services = [];

// Get default price if partner hasn't set custom price
function getDefaultPrice(profession) {
    const defaultPrices = {
        'Electrician': 400,
        'Plumber': 350,
        'Maid': 300,
        'Cleaner': 300,
        'Painter': 500,
        'Carpenter': 400,
        'Mechanic': 450,
        'Tutor': 500,
        'Cook': 400
    };
    return defaultPrices[profession] || 300;
}

// Update the fetchPartners function to include pricing
async function fetchPartners() {
    try {
        console.log("📡 CLIENT: Fetching partners from Firestore...");
        const querySnapshot = await getDocs(collection(db, "users"));
        
        console.log("🔍 CLIENT: ALL PARTNERS FROM FIRESTORE:");
        services = [];
        
        querySnapshot.forEach((doc) => {
            const partnerData = doc.data();
            console.log("👤 CLIENT: Partner Found - ID:", doc.id, "Data:", partnerData);
            
            // Only show partners who have completed their profile and have a profession
            if (partnerData.name && partnerData.profession) {
                services.push({
                    id: doc.id,
                    name: partnerData.name,
                    job: partnerData.profession,
                    rating: partnerData.rating || 4.0,
                    location: partnerData.location || "City",
                    img: partnerData.photoURL || "images/faceless.png",
                    email: partnerData.email,
                    phone: partnerData.phone,
                    price: partnerData.servicePrice || getDefaultPrice(partnerData.profession),
                    experience: partnerData.experience || "1+ years",
                    responseTime: partnerData.responseTime || "Within 30 mins"
                });
            }
        });
        
        console.log("✅ CLIENT: Final partners array with pricing:", services);
        renderServices(services);
        updateFilterOptions();
    } catch (error) {
        console.error("💥 CLIENT: Error fetching partners:", error);
        services = [];
        renderServices(services);
    }
}

function updateFilterOptions() {
    console.log("🔄 Updating filter options...");
    
    if (categoryFilter) {
        const categories = [...new Set(services.map(s => s.job))];
        console.log("📋 Categories found:", categories);
        categoryFilter.innerHTML = '<option value="all">All Categories</option>';
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    }
    
    if (locationFilter) {
        const locations = [...new Set(services.map(s => s.location))];
        console.log("📍 Locations found:", locations);
        locationFilter.innerHTML = '<option value="all">All Locations</option>';
        locations.forEach(location => {
            const option = document.createElement('option');
            option.value = location;
            option.textContent = location;
            locationFilter.appendChild(option);
        });
    }
}

// Update the renderServices function to show prices
// Update the renderServices function to include phone number in booking URL
function renderServices(list) {
    if (!grid) {
        console.error("❌ CLIENT: serviceGrid element not found!");
        return;
    }
    
    grid.innerHTML = "";
    
    if (list.length === 0) {
        grid.innerHTML = '<div class="no-services">No service providers available.</div>';
        return;
    }
    
    list.forEach(s => {
        console.log("🎯 CLIENT: Creating card for worker - Name:", s.name, "Phone:", s.phone);
        
        // Include phone number in the booking URL
        const bookingUrl = `booking.html?workerName=${encodeURIComponent(s.name)}&workerProfession=${encodeURIComponent(s.job)}&workerId=${s.id}&workerPrice=${s.price}&workerPhone=${encodeURIComponent(s.phone || '')}`;
        
        const card = document.createElement('div');
        card.classList.add('card');
        card.innerHTML = `
            <img src="${s.img}" alt="${s.job}" onerror="this.src='images/faceless.png'">
            <h3>${s.job}</h3>
            <p><strong>${s.name}</strong></p>
            <p>⭐ ${s.rating}/5 • ${s.experience}</p>
            <p>📍 ${s.location}</p>
            <p>⏱️ ${s.responseTime}</p>
            <div style="background: #fff3cd; padding: 0.5rem; border-radius: 6px; margin: 0.5rem 0;">
                <strong style="color: #e67e22;">💰 Service Charge: ₹${s.price}</strong>
            </div>
            ${s.phone ? `<p style="color: #28a745; font-size: 14px;">📞 ${s.phone}</p>` : ''}
            <a href="${bookingUrl}" class="btn-primary">Book Now</a>
        `;
        grid.appendChild(card);
    });
}


function applyFilters() {
    console.log("🔍 Applying filters...");
    
    const category = categoryFilter?.value || "all";
    const rating = parseFloat(ratingFilter?.value) || 0;
    const location = locationFilter?.value || "all";

    console.log("Filter values:", { category, rating, location });

    let filtered = services.filter(s => {
        let match = true;
        if (category !== "all") match = match && s.job.toLowerCase() === category.toLowerCase();
        if (!isNaN(rating)) match = match && s.rating >= rating;
        if (location !== "all") match = match && s.location === location;
        return match;
    });

    console.log("Filtered results:", filtered.length);
    renderServices(filtered);
}

// Add event listeners only if elements exist
if (categoryFilter) {
    categoryFilter.addEventListener('change', applyFilters);
    console.log("✅ Category filter listener added");
}
if (ratingFilter) {
    ratingFilter.addEventListener('change', applyFilters);
    console.log("✅ Rating filter listener added");
}
if (locationFilter) {
    locationFilter.addEventListener('change', applyFilters);
    console.log("✅ Location filter listener added");
}

// Check authentication first
onAuthStateChanged(auth, (user) => {
    console.log("🔐 Auth state changed, user:", user ? user.email : "No user");
    
    if (user) {
        console.log("✅ Client logged in:", user.email);
        fetchPartners();
    } else {
        console.log("❌ Client not logged in, redirecting...");
        alert("Please login to view services");
        window.location.href = "login.html";
    }
});

console.log("🎯 services.js initialization complete");