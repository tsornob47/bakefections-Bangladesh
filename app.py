"""Bakefections BD - bakery website (Flask). Edit the SHOP, MENU and GALLERY data below."""
import json, re, time, unicodedata
import xml.etree.ElementTree as ET
from functools import lru_cache
from urllib.parse import quote
from urllib.request import Request, urlopen
from flask import Flask, abort, jsonify, render_template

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
    {"file": "gallery/g01.jpg", "title": "Blue and gold birthday cake"},
    {"file": "gallery/g02.jpg", "title": "Holud ceremony cake"},
    {"file": "gallery/g03.jpg", "title": "Eid Mubarak golden butterfly cake"},
    {"file": "gallery/g04.jpg", "title": "Three tier anniversary cake with flowers"},
    {"file": "gallery/g05.jpg", "title": "Tulip pot birthday cake"},
    {"file": "gallery/g06.jpg", "title": "Red and white rose two tier cake"},
    {"file": "gallery/g07.jpg", "title": "Red drip cake with fresh roses"},
    {"file": "gallery/g08.jpg", "title": "Lily and red drip birthday cake"},
    {"file": "gallery/g09.jpg", "title": "Spider-Man themed cake"},
    {"file": "gallery/g10.jpg", "title": "Red roses and candle cake"},
    {"file": "gallery/g11.jpg", "title": "Butterfly and roses cake"},
    {"file": "gallery/g12.jpg", "title": "First birthday unicorn cake"},
    {"file": "gallery/g13.jpg", "title": "Engagement cake"},
    {"file": "gallery/g14.jpg", "title": "Engagement cake, side view"},
    {"file": "gallery/g15.jpg", "title": "Blue butterfly birthday cake"},
    {"file": "gallery/g16.jpg", "title": "Square birthday cake with blue and purple rosettes"},
    {"file": "gallery/g17.jpg", "title": "Eid Mubarak cake"},
    {"file": "gallery/g18.jpg", "title": "Golden birthday cake"},
    {"file": "gallery/g19.jpg", "title": "Blue drip two tier cake"},
    {"file": "gallery/g20.jpg", "title": "Messi and Argentina football cake"},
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


# ---- flavours (taken from the menu) and minimum pounds -------------------------------------
_FLAVOUR_EXTRA = {
    "basic-bento-cake": ["Chocolate", "Vanilla"], "vanilla-cupcakes": ["Vanilla"], "chocolate-cupcakes": ["Chocolate"],
    "red-velvet-cupcakes": ["Red Velvet"], "vanilla-tub-cake": ["Vanilla"], "chocolate-tub-cake": ["Chocolate"],
    "red-velvet": ["Red Velvet"], "vanilla-dream": ["Vanilla"], "orange-creamsicle": ["Orange"], "lemon-blast": ["Lemon"],
    "strawberry-drizzle": ["Strawberry"], "chocolate-truffle": ["Chocolate"], "mangolicious": ["Mango"],
}
for _g in MENU:
    for _item in _g["items"]:
        fl = [_item["name"].replace(" Cake", "")] if _g["cat"] == "Pastry Cakes" else _FLAVOUR_EXTRA.get(_item["slug"], [])
        _item["flavours"] = "|".join(fl)
        _item["min_lb"] = 2 if "2 pounds" in _item["desc"] else 1
FLAVOURS = sorted({f for _g in MENU for _i2 in _g["items"] for f in _i2["flavours"].split("|") if f})

# ---- occasions ("Who are you celebrating?"): which menu items suit which occasion -------------
_SV = 'viewBox="0 0 48 48" aria-hidden="true"'
OCCASIONS = [
    {"key": "birthday", "label": "Birthday",
     "icon": f'<svg {_SV}><path fill="currentColor" d="M5 26l9-12 30 5v8z"/><path fill="currentColor" d="M5 30h39v4H5z"/><path fill="currentColor" d="M5 37h39v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><circle cx="35" cy="12" r="3.2" fill="currentColor"/></svg>',
     "items": ["vanilla-cake", "chocolate-cake", "black-forest", "butterscotch-cake", "rainbow-layered-cake", "basic-bento-cake", "bento-combo-1", "vanilla-cupcakes", "assorted-large-donut-box"]},
    {"key": "kids", "label": "Kids Parties",
     "icon": f'<svg {_SV}><ellipse cx="24" cy="18" rx="12" ry="15" fill="currentColor"/><path fill="currentColor" d="M24 33l-4 5h8z"/><path d="M24 38c-3 3 3 5 0 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
     "items": ["rainbow-layered-cake", "vanilla-cake", "strawberry-cake", "bento-combo-2", "bento-combo-3", "vanilla-cupcakes", "assorted-mini-donut-box", "cakesicle", "small-heart-pinata"]},
    {"key": "her", "label": "For Her",
     "icon": f'<svg {_SV}><circle cx="24" cy="18" r="11" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M24 29v16M15.5 38h17" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>',
     "items": ["strawberry-cake", "red-velvet-cake", "white-chocolate-mud-cake", "pistachio-cake", "bento-combo-1", "bento-special-box", "bento-combo-box-6-large", "red-velvet-cupcakes", "cakesicle", "strawberry-drizzle"]},
    {"key": "him", "label": "For Him",
     "icon": f'<svg {_SV}><circle cx="20" cy="29" r="11" fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M28 21L41 8M30 7h11v11" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
     "items": ["chocolate-cake", "dark-chocolate-mud-cake", "oreo-cake", "mocha-cake", "black-forest", "bento-combo-box-4-large", "chocolate-cupcakes", "chocolate-truffle", "chocolate-tub-cake"]},
    {"key": "mum", "label": "For Mum",
     "icon": f'<svg {_SV}><path fill="currentColor" d="M24 43S5 31.5 5 18.5C5 11.8 10 8 15 8c4 0 7 2.2 9 5.2C26 10.2 29 8 33 8c5 0 10 3.8 10 10.5C43 31.5 24 43 24 43z"/></svg>',
     "items": ["red-velvet-cake", "white-forest", "pistachio-cake", "butterscotch-cake", "caramel-cake", "vanilla-dream", "bento-special-box", "red-velvet-cupcakes"]},
    {"key": "dad", "label": "For Dad",
     "icon": f'<svg {_SV}><path fill="currentColor" d="M24 4l5.9 12.2 13.4 1.9-9.7 9.4 2.3 13.3L24 34.5 12.1 40.8l2.3-13.3L4.7 18.1l13.4-1.9z"/></svg>',
     "items": ["dark-chocolate-mud-cake", "mocha-cake", "black-forest", "chocolate-cake", "caramel-cake", "chocolate-tub-cake", "chocolate-truffle"]},
    {"key": "friends", "label": "For Friends",
     "icon": f'<svg {_SV}><circle cx="24" cy="15" r="6" fill="currentColor"/><path fill="currentColor" d="M12 37c0-7 5-12 12-12s12 5 12 12v3H12z"/><circle cx="10" cy="20" r="4.2" fill="currentColor"/><circle cx="38" cy="20" r="4.2" fill="currentColor"/><path fill="currentColor" d="M2 36c0-5 3-8.5 8-8.5 1.5 0 2.8.4 4 1-2.5 2.2-4 5-4.3 8.5H2zM46 36c0-5-3-8.5-8-8.5-1.5 0-2.8.4-4 1 2.5 2.2 4 5 4.3 8.5H46z"/></svg>',
     "items": ["oreo-cake", "rainbow-layered-cake", "mango-cake", "assorted-large-donut-box", "assorted-mini-donut-box", "vanilla-cupcakes", "chocolate-tub-cake", "bento-combo-box-4-large", "mangolicious", "orange-creamsicle"]},
    {"key": "anniversary", "label": "Anniversaries",
     "icon": f'<svg {_SV}><circle cx="15" cy="30" r="9.5" fill="none" stroke="currentColor" stroke-width="4.5"/><circle cx="31" cy="30" r="9.5" fill="none" stroke="currentColor" stroke-width="4.5"/><path fill="currentColor" d="M31 3l2 5.5 5.5 2-5.5 2L31 18l-2-5.5-5.5-2 5.5-2z"/></svg>',
     "items": ["red-velvet-cake", "white-chocolate-mud-cake", "bento-special-box", "bento-combo-1", "bento-combo-box-5-large", "large-pinata", "small-heart-pinata", "red-velvet-cupcakes", "red-velvet"]},
]
_by_slug = {_i3["slug"]: _i3 for _g in MENU for _i3 in _g["items"]}
for _o in OCCASIONS:
    for _slug_ in _o["items"]:
        assert _slug_ in _by_slug, "unknown menu item in OCCASIONS: " + _slug_
        _by_slug[_slug_].setdefault("occ", []).append(_o["key"])
for _i3 in _by_slug.values():
    _i3["occ"] = " ".join(_i3.get("occ", []))


# ---- product pages (/menu/<item>): description text ---------------------------------------------
# Ingredients are not guessed. Fill them in here and they appear on the product page, e.g.
# INGREDIENTS = {"default": {"primary": "Flour, Egg, ...", "additional": "Butter, ..."},
#                "red-velvet-cake": {"primary": "...", "additional": "..."}}
INGREDIENTS = {}
ITEMS = {i["slug"]: (g, i) for g in MENU for i in g["items"]}


def product_about(group, item):
    paras = [f"{item['name']} is freshly prepared and homemade by {SHOP['name']}, made with care, attention to detail and a commitment to quality."]
    if item["desc"]:
        paras.append("Good to know: " + item["desc"].rstrip(".") + ".")
    if group.get("note"):
        paras.append(group["note"])
    paras.append("From birthdays and anniversaries to special celebrations, we take custom ideas too. Message us on Messenger or WhatsApp to talk about your design.")
    paras.append("As a takeaway-based bakery, we offer delivery across Dhaka and intercity locations. If you have an allergy or a special dietary need, please tell us before you order.")
    return paras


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



# ---- latest videos of the YouTube channel (read from its public feed, cached for an hour) -------------
YT_CHANNEL_ID = "UCm6Jw8SIgiFWzezlIk8rFfA"
_NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
_FEED = {"t": 0.0, "data": []}


def channel_videos():
    if _FEED["data"] and time.time() - _FEED["t"] < 3600:
        return _FEED["data"]
    try:
        req = Request(f"https://www.youtube.com/feeds/videos.xml?channel_id={YT_CHANNEL_ID}", headers={"User-Agent": "Mozilla/5.0"})
        with urlopen(req, timeout=5) as r:
            root = ET.fromstring(r.read())
        out = []
        for e in root.findall("a:entry", _NS):
            vid = e.findtext("yt:videoId", namespaces=_NS)
            if not vid:
                continue
            st = e.find("m:group/m:community/m:statistics", _NS)
            views = st.get("views") if st is not None else ""
            out.append({"url": f"https://www.youtube.com/watch?v={vid}", "thumb": f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                        "title": e.findtext("a:title", namespaces=_NS) or "Watch on YouTube",
                        "date": (e.findtext("a:published", namespaces=_NS) or "")[:10], "duration": "",
                        "stats": f"{_fmt(int(views))} Views" if views and views.isdigit() else ""})
        if out:
            _FEED.update(t=time.time(), data=out)
    except Exception:
        pass            # YouTube not reachable: keep what we have (or show only the button)
    return _FEED["data"]



# ---- "Ordering, pickup & delivery help" page (edit the answers freely) ---------------------------
HELP = [
    {"id": "h-ordering", "title": "Choosing a cake", "items": [
        ("How do I place an order?", "Pick your items on the menu, add them to your cart and send the order to us on WhatsApp or Messenger. You can also message us directly. Tell us your preferred date and we will confirm availability, the price, and pickup or delivery."),
        ("How do I choose between the cake options?", "For everyday favourites, choose a Pastry Cake by flavour and weight (priced per pound). For smaller treats, try our Bento Cakes, cupcakes, tub cakes, glass cakes, donuts, pi\u00f1atas and cakesicles. Want something personal? Message us your idea or a photo and we will talk it through."),
        ("When will I know the price of a custom design?", "Menu prices are our starting prices. Customization, tall cakes, 2, 3 and 4 tier cakes, extra cake toppers and full fondant (\u09f3400 more per pound) are charged extra. Send us your design, size, flavour and date and we will confirm the final price with you before you commit."),
        ("Can I add writing, candles or a card?", "You can add a message of up to 30 characters when you order a cake on our website. For candles, toppers or a card, ask us when you order and we will tell you what is available and any extra cost."),
        ("How can I check ingredients or allergens?", "Please message us before you order. Tell us the item and the ingredient you need to avoid, so we can talk it through with you."),
    ]},
    {"id": "h-delivery", "title": "Delivery & pickup", "items": [
        ("Can I pick up my order?", "Yes. We are a takeaway-based bakery in Bashundhara, Dhaka. Message us your items and date and we will confirm a pickup time and where to collect."),
        ("Can you deliver to my address?", "Yes, we offer delivery across Dhaka and to intercity locations. Send us your address and date and we will confirm whether we can reach you, the delivery fee and the timing."),
        ("Can I send a cake as a gift?", "Yes. Message us the delivery address, date and time, and any message for the cake. If it is a surprise, let us know so we can plan the handover with you."),
    ]},
    {"id": "h-orders", "title": "Orders, changes & refunds", "items": [
        ("Is my order confirmed?", "An order is confirmed only when we reply on WhatsApp or Messenger with the items, price and date. Until then it is a request, so please wait for our confirmation before making other arrangements."),
        ("Can I change or cancel an order?", "Message us as soon as possible with your order details and the change you need, and we will let you know what is possible."),
        ("What if something went wrong?", "Message us with your order details, and a photo if your order arrived damaged, so we can look into it. Please never share passwords or card details in a chat."),
    ]},
    {"id": "h-terms", "title": "Ordering terms & accessibility", "items": [
        ("Where can I check the terms for my order?", "Before you confirm, check the items, weight, price and any extras. If you want to know about advance payment, cancellation or refund conditions, please ask us before you commit."),
        ("Can I get help using the website?", "If a page or form is hard to use, message us the page name and what you need, and we will help you place your order directly."),
    ]},
]

# Reviews shown to every visitor. Add only real customer reviews here, e.g.
# {"name": "Customer name", "rating": 5, "text": "Their review."}
REVIEWS = []


@app.route("/")
def home():
    map_src = f"https://www.google.com/maps?q={quote(SHOP['address'])}&output=embed"
    wa_link = f"https://wa.me/{SHOP['whatsapp_number']}?text={quote('Hi Bakefections BD, I would like to order a cake.')}"
    return render_template("index.html", page="home", shop=SHOP, occasions=OCCASIONS, flavours=FLAVOURS, menu=MENU, gallery=GALLERY, reviews=REVIEWS, videos=build_videos(), banners=BANNERS, map_src=map_src, wa_link=wa_link)


@app.context_processor
def _inject_shop():
    return {"shop": SHOP, "wa_link": f"https://wa.me/{SHOP['whatsapp_number']}?text={quote('Hi Bakefections BD, I would like to order a cake.')}"}


@app.route("/gallery")
def gallery():
    return render_template("gallery.html", page="gallery", gallery=GALLERY, videos=build_videos())


@app.route("/api/videos")
def api_videos():
    mine = build_videos()
    seen = {v["url"] for v in mine}
    data = mine + [v for v in channel_videos() if v["url"] not in seen]
    resp = jsonify(data)
    resp.headers["Cache-Control"] = "public, s-maxage=3600, stale-while-revalidate=86400" if data else "public, s-maxage=60"
    return resp


@app.route("/menu/<slug>")
def product(slug):
    if slug not in ITEMS:
        abort(404)
    group, item = ITEMS[slug]
    ing = INGREDIENTS.get(slug) or INGREDIENTS.get("default") or {}
    return render_template("product.html", page="product", group=group, item=item, about=product_about(group, item), ing=ing,
                           flavours=[f for f in item["flavours"].split("|") if f], is_cake=group["cat"] in ("Pastry Cakes", "Bento Cakes"))


@app.route("/contact")
def contact():
    return render_template("contact.html", page="contact", map_src=f"https://www.google.com/maps?q={quote(SHOP['address'])}&output=embed")


@app.route("/help")
def help_page():
    return render_template("help.html", page="help", help=HELP)


@app.route("/wishlist")
def wishlist():
    return render_template("wishlist.html", page="wishlist")


@app.route("/our-story")
@app.route("/about")
def our_story():
    return render_template("story.html", page="story")


if __name__ == "__main__":
    app.run(debug=True)
