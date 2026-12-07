const dlg = document.getElementById("contactDialog");
const form = document.getElementById("contactForm");
const msg = document.getElementById("formMsg");
const list = document.getElementById("navList");

document.getElementById("menuBtn").addEventListener("click", (e) => {
  const open = list.classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", open);
});
list.addEventListener("click", (e) => { if (e.target.tagName === "A") list.classList.remove("open"); });

// Any element with data-open-contact scrolls to the Contact section, then opens the form.
document.querySelectorAll("[data-open-contact]").forEach((el) =>
  el.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("contact").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => { msg.textContent = ""; dlg.showModal(); form.name.focus(); }, 450);
  })
);
document.getElementById("closeBtn").addEventListener("click", () => dlg.close());

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = form.querySelector("[type=submit]");
  btn.disabled = true; msg.className = "msg"; msg.textContent = "Sending…";
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error);
    msg.className = "msg ok"; msg.textContent = "Message sent. We'll reply to your email soon.";
    form.reset(); setTimeout(() => dlg.close(), 2500);
  } catch (err) {
    msg.className = "msg err"; msg.textContent = err.message || "Something went wrong. Please try again.";
  } finally { btn.disabled = false; }
});
