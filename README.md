# SmartCalc

Free educational financial calculators for India, presented in Indian Rupees (INR).

## Included calculators
- EMI calculator
- SIP calculator
- Step-up SIP calculator
- Compound interest calculator
- Simple interest calculator
- Loan prepayment calculator

## Project structure
- `index.html` – homepage
- `*-calculator.html` – individual calculator pages
- `script.js` – calculation functions and browser interactions
- `style.css` – responsive design
- `about.html`, `contact.html`, `privacy-policy.html`, `disclaimer.html` – site information
- `robots.txt`, `sitemap.xml` – search engine discovery

## Local preview
Open `index.html` in a browser. The site uses plain HTML, CSS and JavaScript and has no build step or external JavaScript dependencies.

## Calculation conventions
- EMI and SIP periods are converted to the nearest whole month.
- SIP contributions are modelled at the end of each month.
- Step-up SIP contributions increase at the beginning of each investment year and are paid at month end.
- Compound interest uses the selected compounding frequency.
- Loan prepayment is added alongside the first regular EMI after the first month's interest is calculated; the regular EMI stays the same and the remaining tenure reduces.

## Important
Results are educational estimates, not financial advice or guarantees. Confirm loan calculations with your lender. Market-linked investment returns are uncertain.

## Hosting note
GitHub Pages is being used as a development preview. Before operating SmartCalc as a monetized online business, review the host's terms and move to a hosting provider whose current terms permit the intended commercial use.
