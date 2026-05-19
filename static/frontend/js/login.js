const form = document.getElementById("otp-form");
const phoneStep = document.getElementById("phone-step");
const otpStep = document.getElementById("otp-step");
const phoneInput = document.getElementById("phone");
const otpInput = document.getElementById("otp");
const messageBox = document.getElementById("auth-message");
const requestOtpButton = document.getElementById("request-otp-btn");
const verifyOtpButton = document.getElementById("verify-otp-btn");
const changePhoneButton = document.getElementById("change-phone-btn");
const resendOtpButton = document.getElementById("resend-otp-btn");

let currentPhone = "";
let currentStep = "phone";

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (currentStep === "phone") {
        await requestOtp();
        return;
    }

    await verifyOtp();
});

changePhoneButton.addEventListener("click", () => {
    currentStep = "phone";
    currentPhone = "";
    otpInput.value = "";
    phoneStep.classList.remove("hidden");
    otpStep.classList.add("hidden");
    showMessage("", "");
});

resendOtpButton.addEventListener("click", async () => {
    if (!currentPhone) {
        currentStep = "phone";
        phoneStep.classList.remove("hidden");
        otpStep.classList.add("hidden");
        showMessage("Please enter your phone number again.", "error");
        return;
    }

    await sendOtpRequest(currentPhone);
});

async function requestOtp() {
    const phone = normalizePhone(phoneInput.value);

    if (!isValidPhone(phone)) {
        showMessage("Enter a valid phone number. Example: 9123456789", "error");
        return;
    }

    currentPhone = phone;
    await sendOtpRequest(phone);
}

async function sendOtpRequest(phone) {
    setLoading(requestOtpButton, true);
    setLoading(resendOtpButton, true);
    showMessage("Sending OTP...", "info");

    try {
        await AppApi.publicRequest(AppApi.routes.requestOtp, {
            method: "POST",
            body: JSON.stringify({ phone }),
        });

        currentStep = "otp";
        phoneStep.classList.add("hidden");
        otpStep.classList.remove("hidden");
        otpInput.focus();

        showMessage("OTP sent successfully.", "success");
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        setLoading(requestOtpButton, false);
        setLoading(resendOtpButton, false);
    }
}

async function verifyOtp() {
    const otp = otpInput.value.trim();

    if (!isValidOtp(otp)) {
        showMessage("OTP must be exactly 6 digits.", "error");
        return;
    }

    setLoading(verifyOtpButton, true);
    showMessage("Verifying OTP...", "info");

    try {
        const data = await AppApi.publicRequest(AppApi.routes.verifyOtp, {
            method: "POST",
            body: JSON.stringify({
                phone: currentPhone,
                otp,
            }),
        });

        AppApi.saveAuthData(data);
        showMessage("Login successful.", "success");

        window.location.href = "/home/";
    } catch (error) {
        showMessage(error.message, "error");
    } finally {
        setLoading(verifyOtpButton, false);
    }
}

function normalizePhone(value) {
    let phone = value.trim();

    phone = phone.replace(/\s+/g, "");
    phone = phone.replace(/-/g, "");

    if (phone.startsWith("+98")) {
        phone = phone.slice(3);
    }

    if (phone.startsWith("98")) {
        phone = phone.slice(2);
    }

    if (phone.startsWith("0")) {
        phone = phone.slice(1);
    }

    return phone;
}

function isValidPhone(phone) {
    return /^9\d{9}$/.test(phone);
}

function isValidOtp(otp) {
    return /^\d{6}$/.test(otp);
}

function showMessage(message, type) {
    messageBox.textContent = message;
    messageBox.className = "auth-message";

    if (!message) {
        return;
    }

    messageBox.classList.add("show", type);
}

function setLoading(button, isLoading) {
    if (!button) {
        return;
    }

    button.disabled = isLoading;
}