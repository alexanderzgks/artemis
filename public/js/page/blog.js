// Λίστα άρθρων: ζητά μία σελίδα από το API και τη δείχνει.

function createRow(article) {
    const row = createElement("li", "news-row");
    row.append(createDate(article.date));

    if (article.image) {
        const image = createElement("img", "news-image");
        image.src = article.image;
        image.alt = ""; // διακοσμητική, ο τίτλος είναι ακριβώς δίπλα
        image.loading = "lazy";
        row.append(image);
    } else {
        row.classList.add("news-row--no-image");
    }

    const link = createElement("a", "news-link", "Διάβασε το άρθρο");
    link.href = `article.html?id=${article.id}`;
    link.append(createElement("span", "visually-hidden", `: ${article.title}`));
    const arrow = createElement("span", "news-arrow", "→");
    arrow.setAttribute("aria-hidden", "true");
    link.append(arrow);

    const text = createElement("div", "news-text");
    text.append(
        createElement("h3", "", article.title),
        createElement("p", "", article.excerpt),
        link
    );
    row.append(text);
    return row;
}

function showPageLink(selector, page) {
    const link = document.querySelector(selector);
    link.href = page === 1 ? "blog.html" : `blog.html?page=${page}`;
    link.hidden = false;
}

async function loadBlog() {
    const status = document.querySelector("#news-status");
    const page = new URLSearchParams(location.search).get("page") || "1";
    const result = await getJson(`api/articles?page=${encodeURIComponent(page)}`);

    let data = result.data;
    if (result.demo) {
        showDemoNote();
        data = {
            articles: DEMO_ARTICLES.map(a => ({ ...a, excerpt: a.body.replace(/\s+/g, " ") })),
            page: 1,
            has_older: false
        };
    } else if (result.status !== 200) {
        status.textContent = data.error || "Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο.";
        return;
    }

    document.querySelector("#news-list").append(...data.articles.map(createRow));
    if (data.articles.length) {
        status.textContent = "";
    } else {
        status.textContent = data.page === 1
            ? "Τα πρώτα άρθρα έρχονται σύντομα."
            : "Δεν υπάρχουν άλλα άρθρα.";
    }

    if (data.has_older) showPageLink("#older", data.page + 1);
    if (data.page > 1) showPageLink("#newer", data.articles.length ? data.page - 1 : 1);
}

loadBlog();
