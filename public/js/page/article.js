// Ένα άρθρο: διαβάζει το id από τη διεύθυνση, π.χ. article.html?id=5

function showArticle(article) {
    document.title = `${article.title} | Άρτεμης '78`;
    const box = document.querySelector("#article");

    if (article.image) {
        const image = createElement("img", "article-image");
        image.src = article.image;
        image.alt = `Φωτογραφία του άρθρου «${article.title}»`;
        box.append(image);
    }

    const text = createElement("div", "article-text");
    text.append(createElement("h1", "", article.title));
    // Κάθε κενή γραμμή ξεκινά νέα παράγραφο
    for (const paragraph of article.body.split(/\n\s*\n/)) {
        text.append(createElement("p", "", paragraph));
    }

    const content = createElement("div", "article-content");
    content.append(createDate(article.date), text);
    box.append(content);
}

async function loadArticle() {
    const status = document.querySelector("#news-status");
    const id = new URLSearchParams(location.search).get("id") || "";
    if (!id) {
        status.textContent = "Το άρθρο δεν βρέθηκε.";
        return;
    }

    const result = await getJson(`api/articles/${encodeURIComponent(id)}`);
    let article = result.data;
    if (result.demo) {
        showDemoNote();
        article = DEMO_ARTICLES.find(a => String(a.id) === id);
    } else if (result.status >= 500) {
        status.textContent = "Κάτι πήγε στραβά. Δοκίμασε ξανά σε λίγο.";
        return;
    } else if (result.status !== 200) {
        article = null;
    }

    if (!article) {
        status.textContent = "Το άρθρο δεν βρέθηκε.";
        return;
    }
    status.textContent = "";
    showArticle(article);
}

loadArticle();
