"""Bakefections BD - bakery website (Flask). Edit the SHOP, MENU and GALLERY data below."""
import json, re, unicodedata
from functools import lru_cache
from urllib.parse import quote
from urllib.request import urlopen
from flask import Flask, render_template

# Vercel serves everything in /public from its CDN; Flask serves it locally with the same URLs.
app = Flask(__name__, static_folder="public", static_url_path="")

SHOP = {
    "name": "Bakefections BD",
    "tagline": "Cakes baked fresh, made for your moments.",
    # >>> PUT YOUR REAL DETAILS HERE <<<
    "address": "Bashundhara, Dhaka, Bangladesh",
    "phone": "+8801408446136",
    "whatsapp_number": "8801408446136",          # country code + number, no + or spaces
    "facebook": "https://www.facebook.com/Bakefectionsbd",
    "messenger": "https://m.me/Bakefectionsbd",
    "youtube": "https://www.youtube.com/@bakefectionsbd1533",
    "instagram": "https://www.instagram.com/bakefections_bd/",
    "hours": "Sunday to Thursday, 10 AM to 10 PM",
}

# Prices are in BDT (Taka). Source: the Bakefections BD price list.
def _i(name, price, desc=""):
    return {"name": name, "price": price, "desc": desc}

MENU = [
    {"cat": "Pastry Cakes", "unit": "per pound",
     "note": "Full fondant cake: add ৳400 per pound, and extra fondant costs more. Customization, tall cakes, 2, 3 and 4 tier cakes and extra cake toppers are charged extra.",
     "items": [
        _i("Vanilla Cake", "1,000"), _i("Chocolate Cake", "1,050"), _i("Oreo Cake", "1,150"),
        _i("Black Forest", "1,250"), _i("White Forest", "1,250"),
        _i("Red Velvet Cake", "1,200 / 1,500", "Price depends on the frosting"),
        _i("Lemon Cake", "1,000"), _i("Mango Cake", "1,000"), _i("Orange Cake", "1,000"),
        _i("Strawberry Cake", "1,000"), _i("Blueberry Cake", "1,000"), _i("Butterscotch Cake", "1,150"),
        _i("Apple Cake", "1,000"), _i("Mocha Cake", "1,100"), _i("Pineapple Cake", "1,000"),
        _i("Dark Chocolate Mud Cake", "1,400"), _i("White Chocolate Mud Cake", "1,400"),
        _i("Caramel Cake", "1,000"), _i("Pistachio Cake", "1,400"),
        _i("Rainbow Layered Cake", "2,000", "Minimum order: 2 pounds"),
     ]},
    {"cat": "Bento Cakes",
     "note": "Prices vary for premium flavours and customization.",
     "items": [
        _i("Basic Bento Cake", "500", "Starting price, chocolate or vanilla"),
        _i("Bento Combo 1", "850", "1 bento cake and 2 cupcakes"),
        _i("Bento Combo 2", "880", "1 bento cake and 2 small heart piñata"),
        _i("Bento Combo 3", "880", "1 bento cake and 2 cakesicles"),
        _i("Bento Combo Box 4 (Large)", "1,800", "8 cupcakes and 1 bento cake"),
        _i("Bento Combo Box 5 (Large)", "2,000", "8 small heart piñata and 1 bento cake"),
        _i("Bento Combo Box 6 (Large)", "2,050", "8 cakesicles and 1 bento cake"),
        _i("Bento Special Box", "2,200", "2 cakesicles, 2 cupcakes, 2 heart piñata and 1 bento cake"),
     ]},
    {"cat": "Cupcakes",
     "note": "If fondant or extra frosting is added, the price varies with the design.",
     "items": [_i("Vanilla Cupcakes", "650", "6 pieces"), _i("Chocolate Cupcakes", "700", "6 pieces"),
               _i("Red Velvet Cupcakes", "800", "6 pieces")]},
    {"cat": "Tub Cake",
     "note": "If fondant or extra frosting is added, the price varies with the design.",
     "items": [_i("Vanilla Tub Cake", "650", "6 pieces"), _i("Chocolate Tub Cake", "700", "6 pieces")]},
    {"cat": "Donuts", "items": [
        _i("Assorted Mini Donut Box", "800", "12 pieces"),
        _i("Assorted Large Donut Box", "1,000", "6 pieces"),
    ]},
    {"cat": "Glass Cakes", "items": [
        _i("Red Velvet", "150"), _i("Vanilla Dream", "130"), _i("Orange Creamsicle", "140"),
        _i("Lemon Blast", "140"), _i("Strawberry Drizzle", "140"), _i("Chocolate Truffle", "160"),
        _i("Mangolicious", "140"),
     ]},
    {"cat": "Piñata & Cakesicles", "items": [
        _i("Large Piñata", "1,800"),
        _i("Small Heart Piñata", "100", "Per piece, minimum order 4 pieces"),
        _i("Cakesicle", "120", "Per piece, minimum order 4 pieces"),
     ]},
]

# Drop photos into public/images/ with these file names. Missing files show an orange placeholder.
GALLERY = [
    {"file": "cake1.jpg", "title": "Floral drip cake"},
    {"file": "cake2.jpg", "title": "Butterfly cake"},
    {"file": "cake3.jpg", "title": "Unicorn rainbow cake"},
    {"file": "cake4.jpg", "title": "Minimalist cake for couples"},
]


def _slug(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


# Homepage banner slider (files are in public/images/banner/). Add or reorder freely.
BANNERS = [
    {"file": "b1.jpg", "alt": "Blue cake with a moon message and two matching cupcakes in a box"},
    {"file": "b2.jpg", "alt": "Butterscotch cake with caramel drip and cream swirls"},
    {"file": "b3.jpg", "alt": "Eid Mubarak cake with colourful piped flowers"},
    {"file": "b4.jpg", "alt": "White cake with red hearts and a cartoon couple"},
    {"file": "b5.jpg", "alt": "Argentina themed football cake in sky blue and white"},
    {"file": "b6.jpg", "alt": "Blue and white cake with gold spheres and gold leaf"},
    {"file": "b7.jpg", "alt": "Two tier racing car birthday cake with chequered flags"},
    {"file": "b8.jpg", "alt": "Blue cake with a love letter envelope and red hearts"},
]

# Each menu item looks for a photo at public/images/menu/<slug>.jpg (see the README in that folder).
_seen = set()
for _g in MENU:
    for _item in _g["items"]:
        _item["unit"] = _g.get("unit", "")
        _item["num"] = int(re.search(r"\d[\d,]*", _item["price"]).group().replace(",", ""))   # first price, used for the cart total
        _item["slug"] = _slug(_item["name"])
        if _item["slug"] in _seen:
            _item["slug"] = _slug(_g["cat"]) + "-" + _item["slug"]
        _seen.add(_item["slug"])

# YouTube videos shown after the menu. Paste video links (any YouTube link format).
# Thumbnails and titles are added automatically. To set your own title use:
# {"url": "https://www.youtube.com/watch?v=VIDEO_ID", "title": "My title",
#  "date": "2/25/2025", "duration": "01:29", "views": 1500, "likes": 124}
# title, date, duration, views and likes are all optional. Views and likes can be numbers or text like "1.5K".
VIDEOS = [
    # "https://www.youtube.com/watch?v=XXXXXXXXXXX",
]

_ID = re.compile(r"(?:v=|youtu\.be/|shorts/|embed/|live/)([A-Za-z0-9_-]{11})")


@lru_cache(maxsize=64)
def _yt_title(url):
    """Look up a video's title from YouTube; returns "" if that fails."""
    try:
        with urlopen("https://www.youtube.com/oembed?format=json&url=" + quote(url, safe=""), timeout=3) as r:
            return json.load(r).get("title", "")
    except Exception:
        return ""


def _fmt(n):
    if isinstance(n, (int, float)):
        n = int(n)
        if n >= 1_000_000:
            return f"{n / 1_000_000:.1f}M".replace(".0M", "M")
        if n >= 1000:
            return f"{n / 1000:.1f}K".replace(".0K", "K")
    return str(n)


def build_videos():
    out = []
    for v in VIDEOS:
        v = {"url": v} if isinstance(v, str) else v
        m = _ID.search(v["url"])
        if not m:
            continue
        vid = m.group(1)
        url = f"https://www.youtube.com/watch?v={vid}"
        stats = []
        if v.get("views") not in (None, ""):
            stats.append(f"{_fmt(v['views'])} Views")
        if v.get("likes") not in (None, ""):
            stats.append(f"{_fmt(v['likes'])} Likes")
        out.append({"url": url, "thumb": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                    "title": v.get("title") or _yt_title(url) or "Watch on YouTube",
                    "date": v.get("date", ""), "duration": v.get("duration", ""),
                    "stats": " · ".join(stats)})
    return out


# Reviews shown to every visitor. Add only real customer reviews here, e.g.
# {"name": "Customer name", "rating": 5, "text": "Their review."}
REVIEWS = []


@app.route("/")
def home():
    map_src = f"https://www.google.com/maps?q={quote(SHOP['address'])}&output=embed"
    wa_link = f"https://wa.me/{SHOP['whatsapp_number']}?text={quote('Hi Bakefections BD, I would like to order a cake.')}"
    return render_template("index.html", page="home", shop=SHOP, menu=MENU, gallery=GALLERY, reviews=REVIEWS, videos=build_videos(), banners=BANNERS, map_src=map_src, wa_link=wa_link)


@app.context_processor
def _inject_shop():
    return {"shop": SHOP}


@app.route("/gallery")
def gallery():
    return render_template("gallery.html", page="gallery", gallery=GALLERY)


@app.route("/wishlist")
def wishlist():
    return render_template("wishlist.html", page="wishlist")


@app.route("/about")
def about():
    return render_template("about.html", page="about")


if __name__ == "__main__":
    app.run(debug=True)
