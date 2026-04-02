const bookingForm = document.getElementById("bookingForm");
const registerForm = document.getElementById("registerForm");
const removeForm = document.getElementById("removeForm");
const amountInput = document.getElementById("amount");
const amountPreview = document.getElementById("amountPreview");
const confirmation = document.getElementById("confirmation");
const registerConfirmation = document.getElementById("registerConfirmation");
const removeConfirmation = document.getElementById("removeConfirmation");
const ownerCarImageInput = document.getElementById("ownerCarImage");
const uploadHint = document.getElementById("uploadHint");
const uploadPreviewWrap = document.getElementById("uploadPreviewWrap");
const uploadPreviewImage = document.getElementById("uploadPreviewImage");
const registerSubmitButton = registerForm?.querySelector('button[type="submit"]');
const removeSubmitButton = removeForm?.querySelector('button[type="submit"]');
const bookingDate = document.getElementById("bookingDate");
const vehicleSelect = document.getElementById("vehicleType");
const gatedFields = document.querySelectorAll(".gated-field");
const selectionNotice = document.getElementById("selectionNotice");
const ownerInfoText = document.getElementById("ownerInfoText");
const ownerWhatsapp = document.getElementById("ownerWhatsapp");
const ownerCall = document.getElementById("ownerCall");
const removeVehicleNameSelect = document.getElementById("removeVehicleName");
const removeOwnerPhoneInput = document.getElementById("removeOwnerPhone");
const removeLookupHint = document.getElementById("removeLookupHint");
const revealElements = document.querySelectorAll(".reveal");
const cards = document.querySelectorAll(".card");
const showroomGrid = document.querySelector(".showroom-grid");
const filterButtons = document.querySelectorAll(".filter-btn");
const preloader = document.getElementById("preloader");
const preloaderPercent = document.getElementById("preloaderPercent");
const pageTransition = document.getElementById("pageTransition");
const scrollButtons = document.querySelectorAll(".nav-btn[data-scroll-target]");
const truckLightbox = document.getElementById("truckLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");
let formRevealTimer = null;

// Update these to your real business contacts.
const BUSINESS_WHATSAPP_NUMBER = "260971000000";
const BUSINESS_EMAIL = "bookings@trucklinkzambia.com";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MIN_IMAGE_WIDTH = 700;
const MIN_IMAGE_HEIGHT = 450;
const categoryTypeMap = {
  "Light Duty": "light",
  "Medium Duty": "medium",
  "Heavy Duty": "heavy",
  Cars: "car",
};
let activeShowroomFilter = "all";
const vehicleOwners = {
  "3 Ton Truck": { name: "Mr. Banda", phone: "+260971110101" },
  "8 Ton Truck": { name: "Ms. Phiri", phone: "+260971110202" },
  "15 Ton Trailer": { name: "Mr. Mwila", phone: "+260971110303" },
  "Toyota Allion": { name: "Ms. Tembo", phone: "+260971110404" },
  "Toyota Vitz": { name: "Mr. Zulu", phone: "+260971110505" },
  "Toyota Hilux": { name: "Mr. Soko", phone: "+260971110606" },
  Porsche: { name: "Ms. Chileshe", phone: "+260971110707" },
  "Toyota Land Cruiser": { name: "Mr. Ng'andu", phone: "+260971110808" },
};

const currencyFormatter = new Intl.NumberFormat("en-ZM", {
  style: "currency",
  currency: "ZMW",
  minimumFractionDigits: 2,
});

bookingDate.min = new Date().toISOString().split("T")[0];

function formatAmount(value) {
  const numericValue = Number(value) || 0;
  return currencyFormatter.format(numericValue);
}

function sanitizePhoneForWhatsApp(phoneNumber) {
  return phoneNumber.replace(/[^\d]/g, "");
}

function getShowroomCards() {
  return showroomGrid ? Array.from(showroomGrid.querySelectorAll(".showroom-card")) : [];
}

function resetImagePreview() {
  if (uploadPreviewImage) {
    uploadPreviewImage.removeAttribute("src");
  }
  uploadPreviewWrap?.classList.add("hidden-field");
}

function validateImageQuality(file) {
  return new Promise((resolve) => {
    if (!file) {
      resolve({ valid: false, reason: "Please select a car image." });
      return;
    }

    if (!file.type.startsWith("image/")) {
      resolve({ valid: false, reason: "Selected file is not an image." });
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      resolve({ valid: false, reason: "Image is too large. Maximum size is 5MB." });
      return;
    }

    const blobUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const valid = image.width >= MIN_IMAGE_WIDTH && image.height >= MIN_IMAGE_HEIGHT;
      URL.revokeObjectURL(blobUrl);
      if (!valid) {
        resolve({
          valid: false,
          reason: "Image looks too small. Please upload a clearer, higher-quality photo.",
        });
        return;
      }

      resolve({
        valid: true,
        reason: "Great photo quality.",
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      resolve({ valid: false, reason: "Could not read this image file. Try another one." });
    };
    image.src = blobUrl;
  });
}

function setRegistrationSubmitting(isSubmitting) {
  if (!registerSubmitButton) {
    return;
  }

  registerSubmitButton.disabled = isSubmitting;
  registerSubmitButton.classList.toggle("is-loading", isSubmitting);
  registerSubmitButton.textContent = isSubmitting ? "Submitting..." : "Submit Registration";
}

function setRemovalSubmitting(isSubmitting) {
  if (!removeSubmitButton) {
    return;
  }

  removeSubmitButton.disabled = isSubmitting;
  removeSubmitButton.classList.toggle("is-loading", isSubmitting);
  removeSubmitButton.textContent = isSubmitting ? "Processing..." : "Submit Removal Request";
}

function setOwnerActions(selectedVehicle) {
  const owner = vehicleOwners[selectedVehicle];

  if (!owner) {
    ownerInfoText.textContent = "Select a vehicle to view owner details.";
    ownerWhatsapp.href = "#";
    ownerCall.href = "#";
    ownerWhatsapp.classList.add("disabled-link");
    ownerCall.classList.add("disabled-link");
    return;
  }

  const whatsappText = `Hello ${owner.name}, I want to book the ${selectedVehicle}.`;
  const ownerWhatsappLink = `https://wa.me/${sanitizePhoneForWhatsApp(owner.phone)}?text=${encodeURIComponent(whatsappText)}`;

  ownerInfoText.textContent = `Owner: ${owner.name} | Phone: ${owner.phone}`;
  ownerWhatsapp.href = ownerWhatsappLink;
  ownerCall.href = `tel:${owner.phone}`;
  ownerWhatsapp.classList.remove("disabled-link");
  ownerCall.classList.remove("disabled-link");
}

function setShowroomCardStatus(card, status) {
  const nextStatus = status === "booked" ? "booked" : "available";
  card.dataset.status = nextStatus;
  card.classList.toggle("is-booked", nextStatus === "booked");

  const badge = card.querySelector(".vehicle-status");
  if (badge) {
    badge.textContent = nextStatus === "booked" ? "Booked" : "Available";
    badge.classList.toggle("booked", nextStatus === "booked");
    badge.classList.toggle("available", nextStatus === "available");
  }

  const chooseButton = card.querySelector(".select-btn");
  if (chooseButton instanceof HTMLButtonElement) {
    const isBooked = nextStatus === "booked";
    chooseButton.disabled = isBooked;
    chooseButton.textContent = isBooked ? "Unavailable" : "Choose";
    chooseButton.classList.toggle("disabled-link", isBooked);
  }
}

function initializeShowroomCard(card) {
  const meta = card.querySelector(".showroom-meta");
  if (!meta) {
    return;
  }

  if (!meta.querySelector(".vehicle-status")) {
    const badge = document.createElement("span");
    badge.className = "vehicle-status available";
    badge.textContent = "Available";
    const heading = meta.querySelector("h3");
    if (heading) {
      heading.insertAdjacentElement("afterend", badge);
    } else {
      meta.prepend(badge);
    }
  }

  setShowroomCardStatus(card, card.dataset.status || "available");
}

function applyShowroomFilter(selectedFilter) {
  activeShowroomFilter = selectedFilter;
  getShowroomCards().forEach((card) => {
    const cardType = card.dataset.type;
    const showCard = selectedFilter === "all" || cardType === selectedFilter;
    card.classList.toggle("hide", !showCard);
  });
}

function findShowroomCardByVehicleName(vehicleName) {
  return getShowroomCards().find((card) => {
    const title = card.querySelector("h3");
    return title?.textContent?.trim() === vehicleName;
  });
}

function refreshRemovalVehicleOptions() {
  if (!removeVehicleNameSelect || !vehicleSelect) {
    return;
  }

  const previousValue = removeVehicleNameSelect.value;
  removeVehicleNameSelect.innerHTML = `<option value="">Select your vehicle</option>`;

  Array.from(vehicleSelect.options)
    .map((option) => option.value)
    .filter((value) => Boolean(value))
    .forEach((vehicleName) => {
      const option = document.createElement("option");
      option.value = vehicleName;
      option.textContent = vehicleName;
      removeVehicleNameSelect.appendChild(option);
    });

  if (previousValue && Array.from(removeVehicleNameSelect.options).some((option) => option.value === previousValue)) {
    removeVehicleNameSelect.value = previousValue;
  }
}

function updateRemovalVehiclesByPhone(ownerPhone) {
  if (!removeVehicleNameSelect) {
    return;
  }

  const normalizedPhone = sanitizePhoneForWhatsApp(ownerPhone || "");
  removeVehicleNameSelect.innerHTML = `<option value="">Select your vehicle</option>`;

  if (!normalizedPhone) {
    removeVehicleNameSelect.disabled = true;
    if (removeLookupHint) {
      removeLookupHint.textContent = "Enter your phone number to load your vehicles automatically.";
    }
    return;
  }

  const matchedVehicles = Object.entries(vehicleOwners)
    .filter(([, owner]) => sanitizePhoneForWhatsApp(owner.phone) === normalizedPhone)
    .map(([vehicleName]) => vehicleName);

  if (matchedVehicles.length === 0) {
    removeVehicleNameSelect.disabled = true;
    if (removeLookupHint) {
      removeLookupHint.textContent = "No vehicles found for this number.";
    }
    return;
  }

  matchedVehicles.forEach((vehicleName) => {
    const option = document.createElement("option");
    option.value = vehicleName;
    option.textContent = vehicleName;
    removeVehicleNameSelect.appendChild(option);
  });

  removeVehicleNameSelect.disabled = false;
  if (removeLookupHint) {
    removeLookupHint.textContent = `${matchedVehicles.length} vehicle(s) loaded for this number.`;
  }
}

function updateApplicationVisibility() {
  const hasVehicle = Boolean(vehicleSelect.value);
  gatedFields.forEach((field) => field.classList.toggle("hidden-field", !hasVehicle));
}

function openApplicationFormWithLoading(selectedVehicle) {
  if (formRevealTimer) {
    clearTimeout(formRevealTimer);
  }

  gatedFields.forEach((field) => field.classList.add("hidden-field"));
  selectionNotice.classList.add("is-loading");
  selectionNotice.textContent = `Loading application form for ${selectedVehicle}...`;

  formRevealTimer = setTimeout(() => {
    selectionNotice.classList.remove("is-loading");
    gatedFields.forEach((field) => field.classList.remove("hidden-field"));
    selectionNotice.textContent = `Selected vehicle: ${selectedVehicle}. Complete the application below.`;
  }, 850);
}

amountInput.addEventListener("input", () => {
  amountPreview.textContent = `Total: ${formatAmount(amountInput.value)}`;
});

vehicleSelect.addEventListener("change", () => {
  const selectedVehicle = vehicleSelect.value;
  setOwnerActions(selectedVehicle);
  if (selectedVehicle) {
    openApplicationFormWithLoading(selectedVehicle);
  } else {
    if (formRevealTimer) {
      clearTimeout(formRevealTimer);
    }
    selectionNotice.classList.remove("is-loading");
    updateApplicationVisibility();
    selectionNotice.textContent = "Choose a vehicle to open the full application form.";
  }
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.15,
  }
);

revealElements.forEach((element, index) => {
  element.style.transitionDelay = `${Math.min(index * 50, 240)}ms`;
  revealObserver.observe(element);
});

cards.forEach((card, index) => {
  card.style.transitionDelay = `${index * 90}ms`;
});

getShowroomCards().forEach((card) => initializeShowroomCard(card));

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const selectedFilter = button.dataset.filter;

    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    applyShowroomFilter(selectedFilter);
  });
});

if (showroomGrid) {
  showroomGrid.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const selectedCard = target.closest(".showroom-card");
    if (!selectedCard) {
      return;
    }

    const viewButton = target.closest(".view-btn");
    if (viewButton) {
      const image = selectedCard.querySelector("img");
      const title = selectedCard.querySelector("h3");
      if (!image || !title) {
        return;
      }

      lightboxImage.src = image.src;
      lightboxImage.alt = image.alt;
      lightboxCaption.textContent = title.textContent;
      truckLightbox.classList.add("show");
      truckLightbox.setAttribute("aria-hidden", "false");
      return;
    }

    const chooseButton = target.closest(".select-btn");
    if (chooseButton instanceof HTMLButtonElement) {
      const vehicle = chooseButton.dataset.vehicle;
      if (!vehicle) {
        return;
      }

      vehicleSelect.value = vehicle;
      setOwnerActions(vehicle);
      openApplicationFormWithLoading(vehicle);
      pageTransition.classList.add("active");
      setTimeout(() => {
        document.getElementById("booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
        pageTransition.classList.remove("active");
      }, 140);
      return;
    }

  });
}

function closeLightbox() {
  truckLightbox.classList.remove("show");
  truckLightbox.setAttribute("aria-hidden", "true");
}

lightboxClose.addEventListener("click", closeLightbox);

truckLightbox.addEventListener("click", (event) => {
  if (event.target === truckLightbox) {
    closeLightbox();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeLightbox();
  }
});

window.addEventListener("load", () => {
  let progress = 0;
  const progressTimer = setInterval(() => {
    progress += Math.floor(Math.random() * 4) + 2;
    if (progress >= 96) {
      progress = 96;
      clearInterval(progressTimer);
    }
    if (preloaderPercent) {
      preloaderPercent.textContent = `${progress}%`;
    }
  }, 90);

  // Finish to 100% and then fade out for a polished close.
  setTimeout(() => {
    clearInterval(progressTimer);
    if (preloaderPercent) {
      preloaderPercent.textContent = "100%";
    }
    preloader.classList.add("hide");
  }, 5000);
});

scrollButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const targetId = button.dataset.scrollTarget;
    if (!targetId || targetId === "#") {
      return;
    }

    const targetElement = document.querySelector(targetId);
    if (!targetElement) {
      return;
    }

    pageTransition.classList.add("active");

    setTimeout(() => {
      targetElement.scrollIntoView({ behavior: "smooth", block: "start" });
      pageTransition.classList.remove("active");
    }, 180);
  });
});

bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(bookingForm);
  const fullName = formData.get("fullName");
  const phone = formData.get("phone");
  const vehicleType = formData.get("vehicleType");
  const pickup = formData.get("pickup");
  const dropoff = formData.get("dropoff");
  const date = formData.get("bookingDate");
  const amount = formData.get("amount");
  const formattedAmount = formatAmount(amount);
  const cleanCustomerPhone = sanitizePhoneForWhatsApp(String(phone));
  const selectedOwner = vehicleOwners[vehicleType];

  const bookingMessage = [
    "New Vehicle Booking Request",
    `Client: ${fullName}`,
    `Phone: ${cleanCustomerPhone}`,
    `Vehicle: ${vehicleType}`,
    `Route: ${pickup} to ${dropoff}`,
    `Date: ${date}`,
    `Amount: ${formattedAmount}`,
  ].join("\n");

  const whatsappUrl = `https://wa.me/${BUSINESS_WHATSAPP_NUMBER}?text=${encodeURIComponent(bookingMessage)}`;
  const mailtoUrl = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent("New Vehicle Booking Request")}&body=${encodeURIComponent(bookingMessage)}`;
  const alreadyBooked = findShowroomCardByVehicleName(String(vehicleType))?.dataset.status === "booked";

  confirmation.innerHTML = `
    <h3>Booking Confirmed</h3>
    <p><strong>Client:</strong> ${fullName}</p>
    <p><strong>Phone:</strong> ${phone}</p>
    <p><strong>Vehicle:</strong> ${vehicleType}</p>
    <p><strong>Route:</strong> ${pickup} to ${dropoff}</p>
    <p><strong>Date:</strong> ${date}</p>
    <p><strong>Amount:</strong> ${formattedAmount}</p>
    <p><strong>Payment Status:</strong> ${alreadyBooked ? "Paid / Booked" : "Pending Payment"}</p>
    ${
      selectedOwner
        ? `<p><strong>Owner:</strong> ${selectedOwner.name} (${selectedOwner.phone})</p>`
        : ""
    }
    ${
      alreadyBooked
        ? `<p>This vehicle is already booked.</p>`
        : `<button type="button" class="primary-btn mark-paid-btn" data-vehicle="${vehicleType}">Confirm Payment Received</button>`
    }
    <p>Send this booking instantly:</p>
    <div class="confirmation-actions">
      <a class="secondary-btn" href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Send to WhatsApp</a>
      <a class="secondary-btn" href="${mailtoUrl}">Send to Email</a>
      ${
        selectedOwner
          ? `<a class="secondary-btn" href="https://wa.me/${sanitizePhoneForWhatsApp(selectedOwner.phone)}?text=${encodeURIComponent(
              `Hello ${selectedOwner.name}, I selected ${vehicleType} and want to continue with booking.`
            )}" target="_blank" rel="noopener noreferrer">Message Owner</a>`
          : ""
      }
    </div>
  `;

  confirmation.classList.add("show");
  bookingForm.reset();
  setOwnerActions("");
  if (formRevealTimer) {
    clearTimeout(formRevealTimer);
  }
  selectionNotice.classList.remove("is-loading");
  updateApplicationVisibility();
  selectionNotice.textContent = "Choose a vehicle to open the full application form.";
  amountPreview.textContent = "Total: ZMW 0.00";
  confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

confirmation.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  const markPaidButton = target.closest(".mark-paid-btn");
  if (!(markPaidButton instanceof HTMLButtonElement)) {
    return;
  }

  const vehicleName = markPaidButton.dataset.vehicle;
  if (!vehicleName) {
    return;
  }

  const card = findShowroomCardByVehicleName(vehicleName);
  if (card) {
    setShowroomCardStatus(card, "booked");
  }

  markPaidButton.textContent = "Payment Confirmed";
  markPaidButton.disabled = true;
  markPaidButton.classList.add("disabled-link");
});

setOwnerActions("");
updateApplicationVisibility();
refreshRemovalVehicleOptions();
updateRemovalVehiclesByPhone(removeOwnerPhoneInput?.value || "");

removeOwnerPhoneInput?.addEventListener("input", () => {
  updateRemovalVehiclesByPhone(removeOwnerPhoneInput.value);
});

if (registerForm && registerConfirmation) {
  ownerCarImageInput?.addEventListener("change", async () => {
    const selectedFile = ownerCarImageInput.files?.[0];
    const result = await validateImageQuality(selectedFile);
    uploadHint.textContent = result.reason;

    if (!result.valid || !selectedFile) {
      resetImagePreview();
      return;
    }

    uploadPreviewImage.src = URL.createObjectURL(selectedFile);
    uploadPreviewWrap?.classList.remove("hidden-field");
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setRegistrationSubmitting(true);

    const formData = new FormData(registerForm);
    const ownerName = String(formData.get("ownerName") || "");
    const ownerPhone = String(formData.get("ownerPhone") || "");
    const ownerVehicleType = String(formData.get("ownerVehicleType") || "");
    const ownerVehicleModel = String(formData.get("ownerVehicleModel") || "");
    const ownerPlate = String(formData.get("ownerPlate") || "");
    const ownerLocation = String(formData.get("ownerLocation") || "");
    const ownerRate = String(formData.get("ownerRate") || "");
    const ownerCarImage = ownerCarImageInput?.files?.[0];

    const result = await validateImageQuality(ownerCarImage);
    if (!result.valid) {
      uploadHint.textContent = result.reason;
      ownerCarImageInput?.focus();
      setRegistrationSubmitting(false);
      return;
    }

    const registrationMessage = [
      "New Vehicle Owner Registration",
      `Name: ${ownerName}`,
      `Phone: ${ownerPhone}`,
      `Category: ${ownerVehicleType}`,
      `Model: ${ownerVehicleModel}`,
      `Plate: ${ownerPlate}`,
      `Location: ${ownerLocation}`,
      `Rate: ${formatAmount(ownerRate)}`,
      `Image File: ${ownerCarImage?.name || "N/A"}`,
    ].join("\n");

    const ownerWhatsAppUrl = `https://wa.me/${BUSINESS_WHATSAPP_NUMBER}?text=${encodeURIComponent(registrationMessage)}`;
    const ownerMailtoUrl = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent("Vehicle Owner Registration")}&body=${encodeURIComponent(registrationMessage)}`;

    // Mimic send/processing so users see a proper submit state.
    await new Promise((resolve) => setTimeout(resolve, 900));

    registerConfirmation.innerHTML = `
      <h3>Registration Received</h3>
      <p><strong>Name:</strong> ${ownerName}</p>
      <p><strong>Vehicle:</strong> ${ownerVehicleModel} (${ownerVehicleType})</p>
      <p><strong>Location:</strong> ${ownerLocation}</p>
      <p><strong>Rate:</strong> ${formatAmount(ownerRate)}</p>
      <p><strong>Image:</strong> ${ownerCarImage?.name || "Uploaded"}</p>
      <p>You can also send your registration details instantly:</p>
      <div class="confirmation-actions">
        <a class="secondary-btn" href="${ownerWhatsAppUrl}" target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
        <a class="secondary-btn" href="${ownerMailtoUrl}">Send by Email</a>
      </div>
    `;
    registerConfirmation.classList.add("show");

    const mappedType = categoryTypeMap[ownerVehicleType] || "car";
    const newVehicleName = ownerVehicleModel.trim();
    const imageUrl = ownerCarImage ? URL.createObjectURL(ownerCarImage) : "";
    if (showroomGrid && newVehicleName) {
      const newCard = document.createElement("article");
      newCard.className = "showroom-card";
      newCard.dataset.type = mappedType;
      newCard.dataset.status = "available";
      newCard.innerHTML = `
        <img src="${imageUrl}" alt="${newVehicleName}" loading="lazy" />
        <div class="showroom-meta">
          <h3>${newVehicleName}</h3>
          <p>Owner: ${ownerName} | Location: ${ownerLocation}</p>
          <div class="card-actions">
            <button class="view-btn" type="button">View ${mappedType === "car" ? "Car" : "Truck"}</button>
            <button class="select-btn" type="button" data-vehicle="${newVehicleName}">Choose</button>
          </div>
        </div>
      `;
      showroomGrid.prepend(newCard);
      initializeShowroomCard(newCard);
      applyShowroomFilter(activeShowroomFilter);
    }

    if (newVehicleName) {
      vehicleOwners[newVehicleName] = { name: ownerName, phone: ownerPhone };
      const existingOption = Array.from(vehicleSelect.options).some((option) => option.value === newVehicleName);
      if (!existingOption) {
        const option = document.createElement("option");
        option.value = newVehicleName;
        option.textContent = newVehicleName;
        vehicleSelect.appendChild(option);
      }
      refreshRemovalVehicleOptions();
      updateRemovalVehiclesByPhone(removeOwnerPhoneInput?.value || "");
    }

    registerForm.reset();
    resetImagePreview();
    uploadHint.textContent = "Use a clear high-quality photo (JPG/PNG/WebP, max 5MB).";
    registerConfirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setRegistrationSubmitting(false);
  });
}

if (removeForm && removeConfirmation) {
  removeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setRemovalSubmitting(true);

    const formData = new FormData(removeForm);
    const removeOwnerPhone = String(formData.get("removeOwnerPhone") || "").trim();
    const removeVehicleName = String(formData.get("removeVehicleName") || "").trim();
    const removeReason = String(formData.get("removeReason") || "").trim();

    if (!removeVehicleName) {
      removeConfirmation.innerHTML = `<p>Please select a vehicle to remove.</p>`;
      removeConfirmation.classList.add("show");
      setRemovalSubmitting(false);
      return;
    }

    if (removeReason.length < 10) {
      removeConfirmation.innerHTML = `<p>Please provide a clearer reason (at least 10 characters).</p>`;
      removeConfirmation.classList.add("show");
      setRemovalSubmitting(false);
      return;
    }

    const owner = vehicleOwners[removeVehicleName];
    if (!owner || sanitizePhoneForWhatsApp(owner.phone) !== sanitizePhoneForWhatsApp(removeOwnerPhone)) {
      removeConfirmation.innerHTML = `<p>Phone verification failed. Use the same owner phone used during registration.</p>`;
      removeConfirmation.classList.add("show");
      setRemovalSubmitting(false);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 800));

    const card = findShowroomCardByVehicleName(removeVehicleName);
    if (card) {
      card.remove();
    }

    const bookingOption = Array.from(vehicleSelect.options).find((option) => option.value === removeVehicleName);
    if (bookingOption) {
      bookingOption.remove();
    }

    if (vehicleSelect.value === removeVehicleName) {
      vehicleSelect.value = "";
      setOwnerActions("");
      updateApplicationVisibility();
      selectionNotice.textContent = "Choose a vehicle to open the full application form.";
    }

    delete vehicleOwners[removeVehicleName];
    refreshRemovalVehicleOptions();
    updateRemovalVehiclesByPhone(removeOwnerPhoneInput?.value || "");

    removeConfirmation.innerHTML = `
      <h3>Vehicle Removed</h3>
      <p><strong>Vehicle:</strong> ${removeVehicleName}</p>
      <p><strong>Reason:</strong> ${removeReason}</p>
      <p>Your listing has been removed from the showroom and booking form.</p>
    `;
    removeConfirmation.classList.add("show");

    removeForm.reset();
    updateRemovalVehiclesByPhone("");
    removeConfirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setRemovalSubmitting(false);
  });
}
