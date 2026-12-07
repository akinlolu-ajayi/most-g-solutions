# Most G Solutions: Setup Guide

## 0. What's in this folder

```
most-g-solutions/
├── public/                 <- THE WEBSITE (edit these to change content)
│   ├── index.html          <- all sections: About, Services, Team, Contact, footer
│   ├── terms.html          <- Terms and Conditions page
│   ├── styles.css          <- colors, fonts, layout
│   └── script.js           <- menu + "Get in touch" popup behaviour
├── server.js               <- serves the site + emails form submissions to you
├── package.json            <- server dependencies
├── Dockerfile              <- builds the container
├── docker-compose.yml      <- runs the container (port 80)
├── .env.example            <- template for your email settings (secrets)
├── .gitignore / .dockerignore
└── STEPS.md                <- this file
```

**How the contact form reaches your inbox:** the visitor fills in name, email and subject → the page sends it to `server.js` → the server emails it to `MAIL_TO` using your SMTP account (settings in `.env`). Your `.env` holds a password, so it is never uploaded to GitHub (`.gitignore` blocks it).

---

## 1. Create your email sending account (SMTP)

The server needs a mailbox it can send from. Pick one:

**Option A: Zoho Mail (company email, recommended)**
1. Create the mailbox, e.g. `info@yourcompany.com`.
2. Zoho Account → Security → App Passwords → generate one named "website".
3. Use: `SMTP_HOST=smtp.zoho.com`, `SMTP_PORT=465`, `SMTP_USER=info@yourcompany.com`, `SMTP_PASS=<app password>`. (Zoho EU/India accounts use `smtp.zoho.eu` / `smtp.zoho.in`.)

**Option B: Gmail**
1. Turn on 2-Step Verification on the Google account.
2. Google Account → Security → App passwords → create one.
3. Use: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=youraddress@gmail.com`, `SMTP_PASS=<16-character app password>`.

`MAIL_TO` is where enquiries arrive; it can be the same address or any other.

## 2. Add the company's social links

Open `public/index.html`, search for `Follow Us`, and replace the three placeholder URLs:

```html
<a href="https://www.facebook.com/YOUR-PAGE" ...>Facebook</a>
<a href="https://x.com/YOUR-HANDLE" ...>X</a>
<a href="https://www.linkedin.com/company/YOUR-PAGE" ...>LinkedIn</a>
```

Open each real page in your browser, copy the address bar URL, and paste it in. No tools or accounts are needed to connect them; they are plain links.

## 3. Upload to GitHub

On your computer, inside the folder:

```bash
cd most-g-solutions
git init
git add .
git commit -m "Initial Most G Solutions website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/most-g-solutions.git
git push -u origin main
```

(Create the empty repo on github.com first: New repository → no README. A **private** repo is fine; see step 7.)

## 4. Create the EC2 server on AWS

1. Sign in to the AWS Console → search **EC2** → **Launch instance**.
2. **Name:** `most-g-site`.
3. **AMI:** Ubuntu Server 24.04 LTS.
4. **Instance type:** `t3.micro` (or `t2.micro` if free-tier eligible in your region).
5. **Key pair:** Create new key pair → name `mostg-key`, type RSA, format `.pem` → download and keep it safe.
6. **Network settings → Edit → Security group** with these inbound rules:
   - SSH, port 22, Source: **My IP**
   - HTTP, port 80, Source: **Anywhere (0.0.0.0/0)**
   - HTTPS, port 443, Source: **Anywhere** (needed only if you add HTTPS in step 10)
7. **Storage:** 16 GiB gp3.
8. Click **Launch instance**.
9. (Recommended) EC2 → **Elastic IPs** → Allocate → Associate with your instance, so the public IP never changes.

## 5. Connect and set up the server

Copy the public IPv4 address from the EC2 console, then on your computer:

```bash
chmod 400 mostg-key.pem
ssh -i mostg-key.pem ubuntu@YOUR_SERVER_IP
```

On the server:

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
sudo usermod -aG docker ubuntu
exit
```

Reconnect with the same `ssh` command (so the docker group applies), then check:

```bash
docker --version
docker compose version
```

## 6. Pull your code

Public repo:

```bash
git clone https://github.com/YOUR-USERNAME/most-g-solutions.git
cd most-g-solutions
```

## 7. (Private repo only) Allow the server to clone

On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained → create a token with read-only **Contents** access to this repo. Then:

```bash
git clone https://YOUR-USERNAME:YOUR_TOKEN@github.com/YOUR-USERNAME/most-g-solutions.git
cd most-g-solutions
```

## 8. Add your email settings and start the site

```bash
cp .env.example .env
nano .env
```

Fill in the values from step 1. Save with `Ctrl+O`, `Enter`, then exit with `Ctrl+X`. Start:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f
```

Press `Ctrl+C` to leave the logs (the site keeps running). Open `http://YOUR_SERVER_IP` in a browser. Click **Get in touch**, submit the form, and check the `MAIL_TO` inbox (also check spam the first time).

Useful commands:

```bash
docker compose logs --tail 50     # see errors (e.g. wrong SMTP password)
docker compose restart            # restart after editing .env
docker compose down               # stop the site
```

## 9. Point a domain at it (optional)

At your domain registrar, add an **A record**: host `@` (and another for `www`) → your Elastic IP. Wait a few minutes to a few hours.

## 10. Add HTTPS (optional, recommended once you have a domain)

Create `Caddyfile` in the project folder (replace the domain):

```
yourdomain.com, www.yourdomain.com {
    reverse_proxy web:3000
}
```

In `docker-compose.yml`, remove the `ports:` lines under `web:` and add this service (same indentation as `web:`), plus the `volumes:` block at the bottom of the file:

```yaml
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data

volumes:
  caddy_data:
```

Then run `docker compose up -d`. Caddy gets and renews the certificate automatically.

---

## Editing the website

All content lives in `public/`. The `public` folder is mounted live into the container, so **edits show up on refresh with no rebuild.**

**Easiest workflow (edit on GitHub, then pull to the server):**
1. On GitHub, open `public/index.html` → pencil icon → edit → Commit changes.
2. On the server: `cd ~/most-g-solutions && git pull`
3. Refresh the website (use `Ctrl+Shift+R` if you don't see the change).

**Or edit directly on the server:** `nano public/index.html` (remember to commit those changes later, or the next `git pull` may conflict).

If you ever change `server.js`, `package.json` or `.env`, run `docker compose up -d --build`.

**Where each part is in `public/index.html`** (search for these comment markers):

| To change | Search for | What to edit |
|---|---|---|
| Headline and intro | `HERO` | the `<h1>` and `<p>` |
| About Us | `ABOUT (EDIT ME)` | the `<p class="lead">` paragraph and the three `<li>` points |
| Services | `SERVICES` | each `<div class="card">`: title in `<h3>`, text in `<p>` |
| Team | `TEAM (EDIT ME)` | each `<div class="person">`: initials in `class="av"`, name in `<h3>`, role in `<p>` |
| Footer links | `FOOTER` | names and `href` addresses |
| Terms | open `terms.html` | replace the placeholder text |
| Colors | open `styles.css` | the values on the first line (`--indigo`, `--gold`, etc.) |
| Where emails go | `.env` | `MAIL_TO` (then `docker compose restart`) |

To add a team member, copy one whole `<div class="person">…</div>` block and change its text. To use a photo instead of initials, put the image in `public/`, and replace the `<div class="av">…</div>` with `<img src="name.jpg" alt="Full Name" style="width:88px;height:88px;border-radius:50%;object-fit:cover">`.

**Can you ask Claude to help?** Yes. Paste the section you want changed (or tell me the new text) and I'll give you the exact edited code to paste in.

## Troubleshooting

- **Form says "couldn't send":** run `docker compose logs --tail 50`. An `Invalid login` error means a wrong `SMTP_USER` or `SMTP_PASS` (use the app password, not the normal one).
- **Site won't load:** confirm the security group allows port 80 from anywhere and `docker compose ps` shows the container as `Up`.
- **Permission denied on docker:** you skipped the reconnect after `usermod`; log out and back in.
