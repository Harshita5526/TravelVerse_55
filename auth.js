(() => {
"use strict";

/* Login / signup. script.js tabhi load hota hai jab user logged in ho.
   Yeh browser-only (demo) authentication hai, server wali security nahi. */

const USERS = "tv-users";
const SESSION = "tv-session";
const app = document.getElementById("app");

const getUsers = () => {
 try { return JSON.parse(localStorage.getItem(USERS)) || {}; } catch { return {}; }
};

document.documentElement.dataset.theme = localStorage.getItem("tv-theme") || "violet";

const style = document.createElement("style");
style.textContent = `
.auth-box{max-width:400px;margin:60px auto;padding:28px;border:1px solid var(--line);border-radius:22px;background:var(--surface);box-shadow:var(--shadow)}
.auth-box h2{margin-bottom:8px}
.auth-box form{display:grid;gap:10px;margin:18px 0 12px}
.auth-error{color:var(--accent2);min-height:1.6em}
.auth-switch{background:none;border:0;color:var(--accent);padding:0;text-decoration:underline}
.logged-out .main-nav,.logged-out .menu-toggle,.logged-out .theme-toggle{display:none}`;
document.head.appendChild(style);

/* Password seedha save nahi hota, sirf uska hash. */
async function hashPassword(password, salt) {
 const key = await crypto.subtle.importKey(
  "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
 const bits = await crypto.subtle.deriveBits(
  { name:"PBKDF2", salt:new TextEncoder().encode(salt), iterations:100000, hash:"SHA-256" }, key, 256);
 return Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2,"0")).join("");
}

/* Har user ka data alag key me: script.js me koi change nahi chahiye. */
function separateData(user) {
 const shared = k => k === USERS || k === "tv-theme" || k.startsWith("tv-places");
 const rename = k => String(k).startsWith("tv-") && !shared(String(k)) ? `${k}@${user}` : k;
 const get = Storage.prototype.getItem;
 const set = Storage.prototype.setItem;
 Storage.prototype.getItem = function (k) {
  return get.call(this, this === localStorage ? rename(k) : k);
 };
 Storage.prototype.setItem = function (k, v) {
  set.call(this, this === localStorage ? rename(k) : k, v);
 };
}
  function startSite(user) {
  document.body.classList.remove("logged-out");
  separateData(user);

  // Profile wrapper
  const profile = document.createElement("div");
  profile.className = "profile-wrapper";

  // Circular profile button
  const avatar = document.createElement("button");
  avatar.type = "button";
  avatar.className = "profile-circle";
  avatar.textContent = user.charAt(0);
  avatar.setAttribute("aria-label", "Profile menu");
  avatar.setAttribute("aria-expanded", "false");

  // Dropdown menu
  const dropdown = document.createElement("div");
  dropdown.className = "profile-dropdown";
  dropdown.hidden = true;

  // Logout option
  const logout = document.createElement("button");
  logout.type = "button";
  logout.className = "profile-logout";
  logout.textContent = "Logout";

  // Toggle dropdown
  avatar.addEventListener("click", () => {
    dropdown.hidden = !dropdown.hidden;
    avatar.setAttribute("aria-expanded", String(!dropdown.hidden));
  });

  // Logout action
  logout.addEventListener("click", () => {
    sessionStorage.removeItem(SESSION);
    location.hash = "";
    location.reload();
  });

  // Close dropdown on outside click
  document.addEventListener("click", event => {
    if (!profile.contains(event.target)) {
      dropdown.hidden = true;
      avatar.setAttribute("aria-expanded", "false");
    }
  });

  dropdown.appendChild(logout);
  profile.appendChild(avatar);
  profile.appendChild(dropdown);

  document.querySelector(".site-header").appendChild(profile);

  const script = document.createElement("script");
  script.src = "script.js";
  document.body.appendChild(script);
}
function showForm(signup) {
 document.body.classList.add("logged-out");
 app.innerHTML = `
 <section class="auth-box">
  <h2>${signup ? "Create account" : "Welcome back"}</h2>
  <p class="muted">${signup ? "Sign up to start planning." : "Log in to see your trips."}</p>
  <form>
   <input class="field" name="user" placeholder="Email or username" aria-label="Email or username" autocomplete="username" required minlength="3" maxlength="80">
   <input class="field" name="pass" type="password" placeholder="Password (6+ characters)" aria-label="Password" autocomplete="${signup ? "new-password" : "current-password"}" required minlength="6">
   <button class="btn">${signup ? "Sign up" : "Log in"}</button>
  </form>
  <p class="auth-error" role="alert"></p>
  <button type="button" class="auth-switch">${signup ? "Already have an account? Log in" : "New here? Create account"}</button>
 </section>`;

 app.querySelector(".auth-switch").addEventListener("click", () => showForm(!signup));

 app.querySelector("form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.target;
  const fail = text => { app.querySelector(".auth-error").textContent = text; };
  const user = form.elements.user.value.trim().toLowerCase();
  const pass = form.elements.pass.value;

  if (!/^([a-z0-9_]{3,20}|[^\s@]+@[^\s@]+\.[^\s@]+)$/.test(user)) return fail("Enter an email, or 3–20 letters, numbers or _.");
  if (!window.crypto || !crypto.subtle) return fail("Open the site on localhost or https://.");

  try {
   const users = getUsers();
   const found = Object.hasOwn(users, user) ? users[user] : null;

   if (signup) {
    if (found) return fail("This username is taken. Log in instead.");
    const salt = String(Array.from(crypto.getRandomValues(new Uint32Array(4))));
    users[user] = { salt, hash: await hashPassword(pass, salt) };
    localStorage.setItem(USERS, JSON.stringify(users));
   } else if (!found || found.hash !== await hashPassword(pass, found.salt)) {
    return fail("Wrong username or password.");
   }

   sessionStorage.setItem(SESSION, user);
   startSite(user);
  } catch {
   fail("Couldn't save. Check that browser storage is allowed.");
  }
 });
}

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

const current = sessionStorage.getItem(SESSION);
if (current && Object.hasOwn(getUsers(), current)) startSite(current);
else showForm(false);

})();
