document.addEventListener("DOMContentLoaded", () => {
    const logoutButton = document.getElementById("logout-btn");

    if (!logoutButton) {
        return;
    }

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;

        try {
            await AppApi.logout();
        } finally {
            AppApi.clearAuth();
            window.location.href = "/";
        }
    });
});