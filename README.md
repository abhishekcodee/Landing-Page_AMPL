# Absolute Motion | Industrial Automation & Robotics Integration

> **Official Landing Page and Consultation Portal for Absolute Motion Pvt. Ltd.**  
> Delivering high-speed vision-guided servo assembly, multi-axis torque capping, and turnkey pharmaceutical and packaging lines across India.

---

## 🌟 Project Overview

Absolute Motion combines precision robotics, advanced motion control, and intelligent machine vision to transform manufacturing performance. This repository hosts the high-conversion, mobile-responsive landing page and dedicated engineering inquiry portal.

### Key Sections:
1. **Interactive Hero Section:** Value proposition with instant access to case studies and direct consultation CTAs.
2. **Featured Case Studies:**
   - **Case Study 1 (Kit Assembly Machine):** Vision-guided servo machine for pregnancy testing kits (40 kits/min, 75% rejection reduction, payback under 6 months).
   - **Case Study 2 (Torque Capping Machine):** 12-axis servo capping line eliminating straw bending with 90% better cap placement.
   - **Case Study 3 (Fully Automated Bottle Line):** Integrated rotary filling, capping, BOPP labelling, thermal tunnels, and robotic palletizing up to 500 BPM.
3. **Dedicated Consultation & RFQ Section (`#discuss-project`):**
   - Clean, high-converting consultation form placed directly above the footer.
   - Smooth scroll anchor: clicking "Discuss Your Project" anywhere on the page glides smoothly down to this form.
   - Heading: *"Have an Automation Challenge? Let's Build a Smarter Solution."*
   - Three mandatory fields only: **Full Name**, **Phone Number**, **Email Address**.
   - A thank-you confirmation appears after a successful submission.
   - Automated routing: Submissions are posted to the serverless backend (`/api/send-inquiry`), which emails the complete inquiry to **`adsilva@absolutemotion.in`** over SMTP (visitor's email set as Reply-To).
4. **Formal Corporate Footer:** Complete facility credentials in TTC Industrial Area, Rabale MIDC, Navi Mumbai, verified contact desk, and official social channels (Instagram, Facebook, LinkedIn).

---

## 📁 Repository Structure

```
├── api/send-inquiry.js       # Serverless endpoint: validates the form and sends the notification email
├── lib/inquiry-email.js       # Validation + HTML/text email template
├── .env.example               # SMTP environment variables (copy values into your host, never commit secrets)
├── vercel.json                # Function configuration
├── index.html                 # Unified single-page landing page with Hero, Case Studies & Consultation Form
├── assets/
│   └── images/                # High-resolution industrial photography & corporate branding
│       ├── logo.png           # Absolute Motion primary brand mark
│       ├── profile-logo.png
│       ├── hero-bottling.jpg
│       ├── kit-assembly.jpg
│       ├── filling-capping.jpg
│       ├── robotic-palletizing.jpg
│       ├── cleanroom-automation.jpg
│       ├── servo-motion.jpg
│       └── vision-cognex.jpg
├── .gitignore                 # Development environment exclusions
└── README.md                  # Project documentation
```

---

## 🛠️ Technology Stack

- **Markup & Semantics:** HTML5, Semantic Web Elements
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) (CDN) with custom corporate tokens
- **Typography:** Titillium Web & Inter via Google Fonts
- **Iconography:** Google Material Symbols Outlined
- **Form Dispatch:** Vercel serverless function (`api/send-inquiry.js`) + [Nodemailer](https://nodemailer.com/) SMTP delivery to `adsilva@absolutemotion.in`
- **Responsive Layout:** Mobile-first architecture supporting fluid viewport scaling

---

## 🚀 Getting Started

To preview the landing page locally:

1. Clone the repository:
   ```bash
   git clone https://github.com/abhishekcodee/Landing-Page_AMPL.git
   ```
2. Open `index.html` in any modern web browser, or launch using VS Code Live Server.

---

## ✉️ Consultation Form Email Setup (Production)

The form sends every submission to `adsilva@absolutemotion.in` through `POST /api/send-inquiry`.

**Zero-config mode (default):** with no SMTP variables set, the backend relays the inquiry through
FormSubmit.co — no password needed. On first use FormSubmit emails an **Activate Form** link to
`adsilva@absolutemotion.in`; click it once and every later submission is delivered automatically.

**SMTP mode (optional, best deliverability):** set the variables below and the backend sends the
branded HTML email from your own company mailbox instead.
The site must be deployed on a host that runs the `api/` functions (Vercel, zero-config). A purely static
host such as GitHub Pages cannot run the backend.

1. Import this repository into Vercel (Framework preset: **Other**, no build command).
2. In **Project → Settings → Environment Variables** add (for Production and Preview):

   | Variable | Example | Notes |
   |---|---|---|
   | `SMTP_HOST` | `smtp.office365.com` / `smtp.gmail.com` / `smtp.zoho.in` | Your mail provider's SMTP host |
   | `SMTP_PORT` | `587` | `465` for implicit TLS |
   | `SMTP_SECURE` | `false` | `true` when port is `465` |
   | `SMTP_USER` | `noreply@absolutemotion.in` | SMTP login |
   | `SMTP_PASS` | *(secret)* | Password or app password; mark as Sensitive |
   | `MAIL_FROM` | `Absolute Motion Website <noreply@absolutemotion.in>` | Must be a verified company sender on that SMTP account |
   | `MAIL_TO` | `adsilva@absolutemotion.in` | Optional; this is the default |

3. Redeploy, submit a test inquiry on the live site and confirm it arrives in `adsilva@absolutemotion.in`.
   Failures are logged in Vercel → Deployments → Functions logs as `[send-inquiry] Email delivery failed`.

Credentials live only in server-side environment variables; nothing secret is shipped to the browser.

---

## 🏢 Corporate Contact

**Absolute Motion Pvt. Ltd.**  
*R-601/1, TTC Industrial Area, Rabale MIDC, Navi Mumbai - 400701, Maharashtra*  
- **Phone:** +91-22-4500 0947  
- **Email:** info@absolutemotion.in / adsilva@absolutemotion.in  
- **Web:** [absolutemotion.in](https://absolutemotion.in)
