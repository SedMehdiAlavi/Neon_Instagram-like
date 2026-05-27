(function (Neon) {
  "use strict";

  const {
    routes,
    apiRequest,
    requireAuth,
    escapeHtml,
    logout,
  } = Neon;

  const STORY_WIDTH = 1080;
  const STORY_HEIGHT = 1920;

  const imageInput = document.getElementById("storyImageInput");
  const addTextBtn = document.getElementById("addTextBtn");
  const shareStoryBtn = document.getElementById("shareStoryBtn");
  const cancelStoryBtn = document.getElementById("cancelStoryBtn");
  const storyProfileBtn = document.getElementById("storyProfileBtn");
  const logoutBtn = document.getElementById("logoutBtn");

  const fontSizeRange = document.getElementById("fontSizeRange");
  const toggleTextBgBtn = document.getElementById("toggleTextBgBtn");
  const storyMessage = document.getElementById("storyMessage");

  const storyFrame = document.getElementById("storyFrame");
  const storyEmptyState = document.getElementById("storyEmptyState");
  const previewImage = document.getElementById("storyPreviewImage");
  const backdropImage = document.getElementById("storyBackdropImage");
  const textLayer = document.getElementById("storyTextLayer");
  const colorButtons = document.querySelectorAll(".color-dot");

  let selectedImageFile = null;
  let sourceImage = null;
  let previewUrl = "";
  let activeTextItem = null;
  let activeColor = "#ffffff";
  let activeFontSize = 46;

  function setMessage(message, type = "") {
    storyMessage.textContent = message;
    storyMessage.className = "story-message";

    if (type) {
      storyMessage.classList.add(type);
    }
  }

  function revokePreviewUrl() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = "";
    }
  }

  function setControlsEnabled(enabled) {
    addTextBtn.disabled = !enabled;
    shareStoryBtn.disabled = !enabled;
  }

  function setTextControlsEnabled(enabled) {
    fontSizeRange.disabled = !enabled;
    toggleTextBgBtn.disabled = !enabled;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function setActiveTextItem(item) {
    document.querySelectorAll(".story-text-item").forEach((element) => {
      element.classList.remove("active");
      element.setAttribute("contenteditable", "false");
    });

    activeTextItem = item || null;

    if (!activeTextItem) {
      setTextControlsEnabled(false);
      return;
    }

    activeTextItem.classList.add("active");
    activeFontSize = Number(activeTextItem.dataset.fontSize || 46);
    activeColor = activeTextItem.dataset.color || "#ffffff";

    fontSizeRange.value = activeFontSize;
    setTextControlsEnabled(true);

    colorButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.color === activeColor);
    });
  }

  function selectEditableText(element) {
    const range = document.createRange();
    range.selectNodeContents(element);

    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function enableTextEditing(item) {
    setActiveTextItem(item);
    item.setAttribute("contenteditable", "true");
    item.focus();
    selectEditableText(item);
  }

  function updateItemPosition(item, xPercent, yPercent) {
    const x = clamp(xPercent, 6, 94);
    const y = clamp(yPercent, 4, 96);

    item.dataset.x = String(x);
    item.dataset.y = String(y);
    item.style.left = `${x}%`;
    item.style.top = `${y}%`;
  }

  function makeTextItem(text = "Your text") {
    const item = document.createElement("div");

    item.className = "story-text-item";
    item.textContent = text;
    item.dataset.x = "50";
    item.dataset.y = "50";
    item.dataset.color = activeColor;
    item.dataset.fontSize = String(activeFontSize);
    item.dataset.hasBg = "false";

    item.style.color = activeColor;
    item.style.fontSize = `${activeFontSize}px`;

    updateItemPosition(item, 50, 50);

    item.addEventListener("click", () => {
      setActiveTextItem(item);
    });

    item.addEventListener("dblclick", () => {
      enableTextEditing(item);
    });

    item.addEventListener("blur", () => {
      item.setAttribute("contenteditable", "false");

      if (!item.textContent.trim()) {
        item.remove();

        if (activeTextItem === item) {
          setActiveTextItem(null);
        }
      }
    });

    item.addEventListener("input", () => {
      if (!item.textContent.trim()) {
        setMessage("Text is empty. Type something or remove it.", "error");
      } else {
        setMessage("Drag text anywhere, double-click to edit.", "success");
      }
    });

    bindDrag(item);
    textLayer.appendChild(item);
    setActiveTextItem(item);
    enableTextEditing(item);
  }

  function bindDrag(item) {
    let isDragging = false;
    let pointerId = null;

    item.addEventListener("pointerdown", (event) => {
      if (item.getAttribute("contenteditable") === "true") {
        return;
      }

      event.preventDefault();
      setActiveTextItem(item);

      isDragging = true;
      pointerId = event.pointerId;
      item.setPointerCapture(pointerId);
    });

    item.addEventListener("pointermove", (event) => {
      if (!isDragging) {
        return;
      }

      const rect = textLayer.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 100;
      const y = ((event.clientY - rect.top) / rect.height) * 100;

      updateItemPosition(item, x, y);
    });

    function stopDrag() {
      isDragging = false;

      if (pointerId !== null) {
        try {
          item.releasePointerCapture(pointerId);
        } catch {
          // Ignore release errors.
        }
      }

      pointerId = null;
    }

    item.addEventListener("pointerup", stopDrag);
    item.addEventListener("pointercancel", stopDrag);
  }

  function loadSelectedImage(file) {
    revokePreviewUrl();

    selectedImageFile = file;
    sourceImage = null;
    textLayer.innerHTML = "";
    setActiveTextItem(null);

    if (!file) {
      previewImage.classList.add("hidden");
        backdropImage.classList.add("hidden");
        storyEmptyState.classList.remove("hidden");
      setControlsEnabled(false);
      setMessage("No image selected.");
      return;
    }

    previewUrl = URL.createObjectURL(file);

    const img = new Image();

    img.onload = () => {
      sourceImage = img;
      previewImage.src = previewUrl;
      backdropImage.src = previewUrl;

      previewImage.classList.remove("hidden");
      backdropImage.classList.remove("hidden");
      storyEmptyState.classList.add("hidden");

      setControlsEnabled(true);
      setMessage("Image ready. Add text or share it.", "success");
    };

    img.onerror = () => {
      selectedImageFile = null;
      sourceImage = null;
      previewImage.classList.add("hidden");
      backdropImage.classList.add("hidden");
      storyEmptyState.classList.remove("hidden");
      setControlsEnabled(false);
      setMessage("Could not load this image.", "error");
    };

    img.src = previewUrl;
  }

  function drawImageCoverBlurred(ctx, image, canvasWidth, canvasHeight) {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;

  if (imageRatio > canvasRatio) {
    drawHeight = canvasHeight;
    drawWidth = drawHeight * imageRatio;
  } else {
    drawWidth = canvasWidth;
    drawHeight = drawWidth / imageRatio;
  }

  const drawX = (canvasWidth - drawWidth) / 2;
  const drawY = (canvasHeight - drawHeight) / 2;

  ctx.save();

  ctx.filter = "blur(54px)";
  ctx.globalAlpha = 0.92;

  ctx.drawImage(
    image,
    drawX - 90,
    drawY - 90,
    drawWidth + 180,
    drawHeight + 180
  );

  ctx.restore();

  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.restore();
}

function drawImageContain(ctx, image, canvasWidth, canvasHeight) {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth = canvasWidth;
  let drawHeight = canvasHeight;

  if (imageRatio > canvasRatio) {
    drawWidth = canvasWidth;
    drawHeight = drawWidth / imageRatio;
  } else {
    drawHeight = canvasHeight;
    drawWidth = drawHeight * imageRatio;
  }

  const drawX = (canvasWidth - drawWidth) / 2;
  const drawY = (canvasHeight - drawHeight) / 2;

  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
}

function drawStoryBackground(ctx, image, canvasWidth, canvasHeight) {
  ctx.fillStyle = "#050816";
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  drawImageCoverBlurred(ctx, image, canvasWidth, canvasHeight);

  const gradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
  gradient.addColorStop(0, "rgba(0, 0, 0, 0.26)");
  gradient.addColorStop(0.28, "rgba(0, 0, 0, 0.04)");
  gradient.addColorStop(0.72, "rgba(0, 0, 0, 0.04)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0.30)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
}
  function roundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function getTextItems() {
    return Array.from(document.querySelectorAll(".story-text-item"))
      .map((item) => ({
        text: item.innerText.trim(),
        x: Number(item.dataset.x || 50),
        y: Number(item.dataset.y || 50),
        color: item.dataset.color || "#ffffff",
        fontSize: Number(item.dataset.fontSize || 46),
        hasBg: item.dataset.hasBg === "true",
      }))
      .filter((item) => item.text);
  }

  function drawTextItem(ctx, item) {
    const scale = STORY_WIDTH / storyFrame.getBoundingClientRect().width;
    const fontSize = Math.round(item.fontSize * scale);
    const lineHeight = fontSize * 1.18;
    const lines = item.text.split(/\n+/).map((line) => line.trim()).filter(Boolean);

    if (!lines.length) {
      return;
    }

    const x = (item.x / 100) * STORY_WIDTH;
    const y = (item.y / 100) * STORY_HEIGHT;

    ctx.save();
    ctx.font = `950 ${fontSize}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const maxLineWidth = Math.max(...lines.map((line) => ctx.measureText(line).width));
    const blockHeight = lines.length * lineHeight;
    const startY = y - ((lines.length - 1) * lineHeight) / 2;

    if (item.hasBg) {
      const paddingX = fontSize * 0.45;
      const paddingY = fontSize * 0.28;

      roundedRect(
        ctx,
        x - maxLineWidth / 2 - paddingX,
        y - blockHeight / 2 - paddingY,
        maxLineWidth + paddingX * 2,
        blockHeight + paddingY * 2,
        fontSize * 0.34
      );

      ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
      ctx.fill();
    }

    ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
    ctx.shadowBlur = fontSize * 0.28;
    ctx.shadowOffsetY = fontSize * 0.08;
    ctx.fillStyle = item.color;

    lines.forEach((line, index) => {
      ctx.fillText(line, x, startY + index * lineHeight);
    });

    ctx.restore();
  }

  function buildStoryBlob() {
    return new Promise((resolve, reject) => {
      if (!sourceImage) {
        reject(new Error("Select an image first."));
        return;
      }

      const canvas = document.createElement("canvas");
      canvas.width = STORY_WIDTH;
      canvas.height = STORY_HEIGHT;

      const ctx = canvas.getContext("2d");

      drawStoryBackground(ctx, sourceImage, STORY_WIDTH, STORY_HEIGHT);
      drawImageContain(ctx, sourceImage, STORY_WIDTH, STORY_HEIGHT);

      getTextItems().forEach((item) => {
        drawTextItem(ctx, item);
      });

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Could not render story image."));
            return;
          }

          resolve(blob);
        },
        "image/jpeg",
        0.92
      );
    });
  }

  async function shareStory() {
    if (!selectedImageFile || !sourceImage) {
      setMessage("Select an image first.", "error");
      return;
    }

    shareStoryBtn.disabled = true;
    shareStoryBtn.textContent = "Sharing...";
    setMessage("Rendering your story...");

    try {
      const blob = await buildStoryBlob();
      const storyFile = new File([blob], `story-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });

      const formData = new FormData();
      formData.append("media", storyFile);
      formData.append("text", getTextItems().map((item) => item.text).join("\n"));

      await apiRequest(routes.createStory, {
        method: "POST",
        body: formData,
      });

      setMessage("Story shared successfully.", "success");

      window.setTimeout(() => {
        window.location.href = "/home/";
      }, 700);
    } catch (error) {
      setMessage(error.message || "Could not share story.", "error");
      shareStoryBtn.disabled = false;
      shareStoryBtn.textContent = "Share story";
    }
  }

  async function loadProfile() {
    try {
      const profile = await apiRequest(routes.myProfile);
      const username = profile.username || "neon_user";
      const fullName = profile.full_name || "Neon User";

      Neon.setAvatarElement(storyProfileBtn, profile.image, username || fullName, fullName);

      document.querySelectorAll('[data-page="profile"] .nav-icon').forEach((item) => {
        Neon.setAvatarElement(item, profile.image, username || fullName, fullName);
      });

      Neon.saveCurrentProfile(profile);
    } catch {
      // Keep default avatar.
    }
  }

  function bindEvents() {
    imageInput.addEventListener("change", () => {
      const file = imageInput.files[0] || null;
      loadSelectedImage(file);
    });

    addTextBtn.addEventListener("click", () => {
      makeTextItem("Your text");
    });

    shareStoryBtn.addEventListener("click", shareStory);

    cancelStoryBtn.addEventListener("click", () => {
      window.location.href = "/home/";
    });

    storyProfileBtn.addEventListener("click", () => {
      window.location.href = "/profile/";
    });

    fontSizeRange.addEventListener("input", () => {
      activeFontSize = Number(fontSizeRange.value);

      if (!activeTextItem) {
        return;
      }

      activeTextItem.dataset.fontSize = String(activeFontSize);
      activeTextItem.style.fontSize = `${activeFontSize}px`;
    });

    toggleTextBgBtn.addEventListener("click", () => {
      if (!activeTextItem) {
        return;
      }

      const nextValue = activeTextItem.dataset.hasBg !== "true";

      activeTextItem.dataset.hasBg = String(nextValue);
      activeTextItem.classList.toggle("with-bg", nextValue);
    });

    colorButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeColor = button.dataset.color || "#ffffff";

        colorButtons.forEach((item) => item.classList.remove("active"));
        button.classList.add("active");

        if (!activeTextItem) {
          return;
        }

        activeTextItem.dataset.color = activeColor;
        activeTextItem.style.color = activeColor;
      });
    });

    textLayer.addEventListener("click", (event) => {
      if (event.target === textLayer) {
        setActiveTextItem(null);
      }
    });

    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await logout();
      });
    }

    window.addEventListener("beforeunload", revokePreviewUrl);
  }

  async function init() {
    requireAuth();
    Neon.enforceCompletedProfile();

    setControlsEnabled(false);
    setTextControlsEnabled(false);
    bindEvents();

    await loadProfile();
  }

  init();
})(window.Neon);