const API_BASE_URL = window.location.origin;

    const ENDPOINTS = {
      requestOtp: `${API_BASE_URL}/account/request-otp/`,
      verifyOtp: `${API_BASE_URL}/account/verify-otp/`,
    };

    const STORAGE_KEYS = {
      access: "access_token",
      refresh: "refresh_token",
      user: "user",
    };

    const authForm = document.getElementById("authForm");
    const phoneScreen = document.getElementById("phoneScreen");
    const otpScreen = document.getElementById("otpScreen");

    const countryCode = document.getElementById("countryCode");
    const phoneInput = document.getElementById("phone");
    const phoneHint = document.getElementById("phoneHint");
    const sendBtn = document.getElementById("sendBtn");

    const otpInputs = Array.from(document.querySelectorAll(".otp-input"));
    const otpHint = document.getElementById("otpHint");
    const verifyBtn = document.getElementById("verifyBtn");
    const changeNumberBtn = document.getElementById("changeNumberBtn");
    const resendBtn = document.getElementById("resendBtn");

    let currentStep = "phone";
    let backendPhone = "";
    let displayPhone = "";
    let resendTimerId = null;
    let resendSeconds = 30;

    function digitsOnly(value) {
      return value.replace(/\D/g, "");
    }

    function normalizePhoneForBackend() {
      let phone = digitsOnly(phoneInput.value.trim());

      if (phone.startsWith("0098")) {
        phone = phone.slice(4);
      }

      if (phone.startsWith("98")) {
        phone = phone.slice(2);
      }

      if (phone.startsWith("0")) {
        phone = phone.slice(1);
      }

      return phone.slice(0, 10);
    }

    function isValidIranPhone(value) {
      return /^9\d{9}$/.test(value);
    }

    function setHint(element, message, type = "") {
      element.textContent = message;
      element.classList.remove("error", "success");

      if (type) {
        element.classList.add(type);
      }
    }

    function updatePhoneState() {
      backendPhone = normalizePhoneForBackend();
      displayPhone = `${countryCode.value}${backendPhone}`;
      const valid = isValidIranPhone(backendPhone);

      sendBtn.disabled = !valid;

      if (!phoneInput.value.trim()) {
        setHint(phoneHint, "Enter your phone number to receive a 6-digit code.");
      } else if (!valid) {
        setHint(phoneHint, "Please enter a valid Iranian mobile number. Example: 9123456789", "error");
      } else {
        setHint(phoneHint, "Ready to send your verification code.", "success");
      }
    }

    function showStep(step) {
      currentStep = step;
      const isPhone = step === "phone";

      phoneScreen.classList.toggle("active", isPhone);
      otpScreen.classList.toggle("active", !isPhone);

      if (isPhone) {
        phoneInput.focus({ preventScroll: true });
      } else {
        otpInputs[0].focus({ preventScroll: true });
      }
    }

    async function requestOtp(phone) {
      const response = await fetch(ENDPOINTS.requestOtp, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone }),
      });

      const data = await getResponseJson(response);

      if (!response.ok) {
        throw new Error(data.detail || data.phone || "Unable to send code.");
      }

      return data;
    }

    async function verifyOtp(phone, otp) {
      const response = await fetch(ENDPOINTS.verifyOtp, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ phone, otp }),
      });

      const data = await getResponseJson(response);

      if (!response.ok) {
        throw new Error(data.detail || data.otp || "Invalid or expired code.");
      }

      return data;
    }

    async function getResponseJson(response) {
      try {
        return await response.json();
      } catch {
        return {};
      }
    }

    function saveAuthData(data) {
      localStorage.setItem(STORAGE_KEYS.access, data.access);
      localStorage.setItem(STORAGE_KEYS.refresh, data.refresh);
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
    }

    function getOtpValue() {
      return otpInputs.map((input) => input.value).join("");
    }

    function clearOtp() {
      otpInputs.forEach((input) => {
        input.value = "";
      });
      verifyBtn.disabled = true;
    }

    function updateOtpState() {
      const code = getOtpValue();
      verifyBtn.disabled = !/^\d{6}$/.test(code);

      if (!code) {
        setHint(otpHint, `Code sent to ${displayPhone}.`);
      } else if (code.length < 6) {
        setHint(otpHint, "Enter the complete 6-digit code.");
      } else {
        setHint(otpHint, "Code is ready to verify.", "success");
      }
    }

    function startResendTimer() {
      window.clearInterval(resendTimerId);
      resendSeconds = 30;
      resendBtn.disabled = true;
      resendBtn.textContent = `Resend in ${resendSeconds}s`;

      resendTimerId = window.setInterval(() => {
        resendSeconds -= 1;
        resendBtn.textContent = `Resend in ${resendSeconds}s`;

        if (resendSeconds <= 0) {
          window.clearInterval(resendTimerId);
          resendBtn.disabled = false;
          resendBtn.textContent = "Resend code";
        }
      }, 1000);
    }

    async function handleSendOtp() {
      updatePhoneState();

      if (sendBtn.disabled) {
        return;
      }

      sendBtn.disabled = true;
      sendBtn.textContent = "Sending...";

      try {
        await requestOtp(backendPhone);

        setHint(otpHint, `Code sent to ${displayPhone}.`, "success");
        clearOtp();
        showStep("otp");
        startResendTimer();
      } catch (error) {
        setHint(phoneHint, error.message || "Something went wrong. Please try again.", "error");
      } finally {
        sendBtn.textContent = "Continue";
        updatePhoneState();
      }
    }

    async function handleVerifyOtp() {
      const code = getOtpValue();

      if (!/^\d{6}$/.test(code)) {
        setHint(otpHint, "Enter the complete 6-digit code.", "error");
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.textContent = "Verifying...";

      try {
        const data = await verifyOtp(backendPhone, code);

        saveAuthData(data);
        setHint(otpHint, "Verified successfully. Redirecting...", "success");
        verifyBtn.textContent = "Verified";

        window.setTimeout(() => {
          window.location.href = "/home/";
        }, 400);
      } catch (error) {
        setHint(otpHint, error.message || "Verification failed. Please try again.", "error");
        clearOtp();
        verifyBtn.textContent = "Verify";
        otpInputs[0].focus({ preventScroll: true });
      }
    }

    phoneInput.addEventListener("input", () => {
      phoneInput.value = phoneInput.value
        .replace(/[^\d\s()+-]/g, "")
        .replace(/\s{2,}/g, " ");

      updatePhoneState();
    });

    countryCode.addEventListener("change", updatePhoneState);

    otpInputs.forEach((input, index) => {
      input.addEventListener("input", () => {
        input.value = digitsOnly(input.value).slice(-1);

        if (input.value && index < otpInputs.length - 1) {
          otpInputs[index + 1].focus({ preventScroll: true });
        }

        updateOtpState();
      });

      input.addEventListener("keydown", (event) => {
        if (event.key === "Backspace" && !input.value && index > 0) {
          otpInputs[index - 1].focus({ preventScroll: true });
          otpInputs[index - 1].value = "";
          updateOtpState();
        }

        if (event.key === "ArrowLeft" && index > 0) {
          otpInputs[index - 1].focus({ preventScroll: true });
        }

        if (event.key === "ArrowRight" && index < otpInputs.length - 1) {
          otpInputs[index + 1].focus({ preventScroll: true });
        }
      });

      input.addEventListener("paste", (event) => {
        event.preventDefault();

        const pasted = digitsOnly(event.clipboardData.getData("text")).slice(0, 6);

        otpInputs.forEach((otpInput, otpIndex) => {
          otpInput.value = pasted[otpIndex] || "";
        });

        const nextIndex = Math.min(pasted.length, otpInputs.length - 1);
        otpInputs[nextIndex].focus({ preventScroll: true });
        updateOtpState();
      });
    });

    authForm.addEventListener("submit", (event) => {
      event.preventDefault();

      if (currentStep === "phone") {
        handleSendOtp();
      } else {
        handleVerifyOtp();
      }
    });

    changeNumberBtn.addEventListener("click", () => {
      window.clearInterval(resendTimerId);
      clearOtp();
      setHint(phoneHint, "Enter your phone number to receive a 6-digit code.");
      showStep("phone");
      updatePhoneState();
    });

    resendBtn.addEventListener("click", async () => {
      if (resendBtn.disabled) {
        return;
      }

      resendBtn.disabled = true;
      resendBtn.textContent = "Sending...";

      try {
        await requestOtp(backendPhone);

        clearOtp();
        setHint(otpHint, `New code sent to ${displayPhone}.`, "success");
        startResendTimer();
      } catch (error) {
        setHint(otpHint, error.message || "Could not resend the code. Please try again.", "error");
        resendBtn.disabled = false;
        resendBtn.textContent = "Resend code";
      }
    });

    window.addEventListener("resize", () => {
      document.body.style.height = `${window.innerHeight}px`;
      window.setTimeout(() => {
        document.body.style.height = "100dvh";
      }, 120);
    });

    updatePhoneState();