"""Bakefections BD - bakery website (Flask). Edit the SHOP, MENU and GALLERY data below."""
from urllib.parse import quote
from flask import Flask, render_template

# Vercel serves everything in /public from its CDN; Flask serves it locally with the same URLs.
app = Flask(__name__, static_folder="public", static_url_path="")

SHOP = {
    "name": "Bakefections BD",
    "tagline": "Cakes baked fresh, made for your moments.",
    # >>> PUT YOUR REAL DETAILS HERE <<<
    "address": "House 12, Road 5, Dhanmondi, Dhaka 1209, Bangladesh",
    "phone": "+8801700000000",
    "whatsapp_number": "8801700000000",          # country code + number, no + or spaces
    "facebook": "https://www.facebook.com/your-page",
    "instagram": "https://www.instagram.com/your-handle",
    "hours": "Every day, 10:00 am to 9:00 pm",
}

# Prices are in BDT. Change freely.
MENU = [
    {"cat": "Cakes", "items": [
        {"name": "Classic Chocolate Cake", "desc": "Rich cocoa sponge, chocolate ganache.", "price": 1200},
        {"name": "Red Velvet Cake", "desc": "Cream cheese frosting, soft crumb.", "price": 1500},
        {"name": "Butterscotch Cake", "desc": "Caramel crunch and whipped cream.", "price": 1300},
        {"name": "Custom Celebration Cake", "desc": "Your theme, flavour and message.", "price": 2000},
    ]},
    {"cat": "Cupcakes", "items": [
        {"name": "Vanilla Cupcake", "desc": "Buttercream swirl.", "price": 120},
        {"name": "Chocolate Cupcake", "desc": "Double chocolate.", "price": 140},
        {"name": "Box of 6 Cupcakes", "desc": "Mixed flavours.", "price": 750},
    ]},
    {"cat": "Pastries", "items": [
        {"name": "Chocolate Pastry", "desc": "Single slice, fresh daily.", "price": 150},
        {"name": "Fruit Pastry", "desc": "Seasonal fruit and cream.", "price": 160},
        {"name": "Brownie", "desc": "Fudgy, with walnut.", "price": 130},
    ]},
]

# Drop photos into public/images/ with these file names. Missing files show an orange placeholder.
GALLERY = [
    {"file": "cake1.jpg", "title": "Birthday cakes"},
    {"file": "cake2.jpg", "title": "Wedding cakes"},
    {"file": "cake3.jpg", "title": "Cupcakes"},
    {"file": "cake4.jpg", "title": "Custom designs"},
    {"file": "cake5.jpg", "title": "Anniversary cakes"},
    {"file": "cake6.jpg", "title": "Pastries"},
]


@app.route("/")
def home():
    map_src = f"https://www.google.com/maps?q={quote(SHOP['address'])}&output=embed"
    wa_link = f"https://wa.me/{SHOP['whatsapp_number']}?text={quote('Hi Bakefections BD, I would like to order a cake.')}"
    return render_template("index.html", shop=SHOP, menu=MENU, gallery=GALLERY, map_src=map_src, wa_link=wa_link)


if __name__ == "__main__":
    app.run(debug=True)
