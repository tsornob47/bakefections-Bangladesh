# Bakefections BD website (Flask + Vercel)

## Edit your details
Open `app.py` and change SHOP (address, phone, WhatsApp number, Facebook, Instagram), MENU and GALLERY.
Put cake photos in `public/images/` named cake1.jpg ... cake6.jpg (or change the names in GALLERY).

## Run locally
    python -m venv .venv && source .venv/bin/activate   (Windows: .venv\Scripts\activate)
    pip install -r requirements.txt
    python app.py        # open http://127.0.0.1:5000

## Deploy on Vercel
1. Push this folder to a GitHub repo, then import it at vercel.com/new (Vercel detects Flask automatically).
   Or: `npm i -g vercel` then run `vercel` in this folder.

## Uploading to GitHub
GitHub does not unzip files. Unzip bakefections-site.zip on your computer first, then open your repository,
choose Add file > Upload files, and drag in everything INSIDE the unzipped "bakefections" folder
(app.py, requirements.txt, vercel.json, templates, public ...). Commit, and Vercel redeploys by itself.

## Where things are
- app.py ........ shop details, menu, occasions, gallery photo list, help page answers
- templates/ .... the pages (home, gallery, our story, contact, help, product, wishlist)
- public/ ....... css, js, images (menu photos in images/menu, gallery photos in images/gallery), hero video
