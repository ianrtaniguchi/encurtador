const form = document.querySelector("#shorten-form");
const submitButton = document.querySelector("#submit");
const statusText = document.querySelector("#status");
const result = document.querySelector("#result");
const shortUrl = document.querySelector("#short-url");
const customSlug = document.querySelector("#custom-slug");

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

function shorten(url, slug) {
  return new Promise((resolve, reject) => {
    const callbackName = `isgd_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const cleanup = () => {
      delete window[callbackName];
      script.remove();
      clearTimeout(timeout);
    };
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error("O serviço demorou para responder. Tente novamente."));
    }, 15000);

    window[callbackName] = (data) => {
      cleanup();
      if (data?.shorturl) {
        const parsed = new URL(data.shorturl);
        if (parsed.protocol === "https:" && parsed.hostname === "is.gd") resolve(parsed.href);
        else reject(new Error("O serviço retornou um endereço inesperado."));
      } else reject(new Error(data?.errormessage || "Não foi possível encurtar esse link."));
    };

    const params = new URLSearchParams({ format: "json", callback: callbackName, url });
    if (slug) params.set("shorturl", slug);
    script.src = `https://is.gd/create.php?${params}`;
    script.onerror = () => {
      cleanup();
      reject(new Error("Não foi possível conectar ao serviço de encurtamento."));
    };
    document.head.append(script);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const url = new URL(form.elements.url.value.trim());
  const slug = customSlug.value.trim();
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    setStatus("Use um endereço que comece com http:// ou https://.", true);
    return;
  }
  result.hidden = true;
  setStatus("Criando seu link curto…");
  submitButton.disabled = true;
  try {
    const created = await shorten(url.href, slug);
    shortUrl.value = created;
    document.querySelector("#open-short").href = created;
    result.hidden = false;
    setStatus("Link pronto para compartilhar.");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shortUrl.value);
    setStatus("Link copiado.");
  } catch {
    shortUrl.select();
    setStatus("Selecione e copie o link.", true);
  }
});
