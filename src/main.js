import "./style.css";
import {supabase} from "./supabase.js";



const app = document.querySelector("#app");

app.innerHTML = `
  <div class="initial-loader">
    <div class="initial-loader-brand">
      <span>✦</span>
      <strong>JOTHI CRACKERS</strong>
      <small>Celebrating Generations. Lighting Vellore.</small>
    </div>
    <div class="initial-loader-line"></div>
  </div>
`;

let products = [];
let categories = ["all"];

let cart = [];
let currentCategory = "all";
let currentPage = 1;

const PRODUCTS_PER_PAGE = 10;

const WHATSAPP_NUMBER = "919994687108";

const MAPS_URL =
  "https://maps.app.goo.gl/pxtkc51PXGSdkjWK9";

/* =========================================================
   HELPERS
========================================================= */

async function loadProducts() {
  const { data, error } = await supabase
    .from("products")
    .select(`
      id,
      name,
      unit,
      price,
      category_id,
      categories (
        name
      )
    `)
    .eq("is_active", true)
    .order("id");

  if (error) {
    console.error("Supabase product loading failed:", error);

    const tableBody =
      document.querySelector("#product-table-body");

    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-products">
            <div class="empty-box">
              <span>⚠</span>
              <h3>Unable to load products</h3>
              <p>
                Please refresh the page and try again.
              </p>
            </div>
          </td>
        </tr>
      `;
    }

    return false;
  }

  products = data.map((product) => ({
    id: product.id,
    name: product.name,
    unit: product.unit,
    price:
      product.price === null
        ? null
        : Number(product.price),
    category:
      product.categories?.name || "Other",
  }));

  categories = [
    "all",
    ...new Set(
      products.map((product) => product.category)
    ),
  ];

  console.log(
    `✅ Products loaded from Supabase: ${products.length}`
  );

  return true;
}

function money(value) {
  if (value === null || value === undefined) {
    return "Price on request";
  }

  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function getCartItem(id) {
  return cart.find((item) => item.id === id);
}

function getQuantity(id) {
  const item = getCartItem(id);
  return item ? item.quantity : 0;
}

function getCartCount() {
  return cart.reduce(
    (total, item) => total + item.quantity,
    0
  );
}

function getCartTotal() {
  return cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* =========================================================
   CART
========================================================= */

function addToCart(id) {
  const product = products.find(
    (item) => item.id === id
  );

  if (!product || product.price === null) {
    return;
  }

  const existing = getCartItem(id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      ...product,
      quantity: 1,
    });
  }

  updateEverything();
}

function changeQuantity(id, amount) {
  const item = getCartItem(id);

  if (!item) {
    if (amount > 0) {
      addToCart(id);
    }

    return;
  }

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(
      (cartItem) => cartItem.id !== id
    );
  }

  updateEverything();
}

function removeFromCart(id) {
  cart = cart.filter(
    (item) => item.id !== id
  );

  updateEverything();
}

function clearCart() {
  cart = [];
  updateEverything();
}

function updateCartUI() {
  const count = getCartCount();
  const total = getCartTotal();

  const cartCount =
    document.querySelector("#cart-count");

  const floatingCount =
    document.querySelector("#floating-cart-count");

  const floatingTotal =
    document.querySelector("#floating-cart-total");

  const floatingCart =
    document.querySelector("#floating-cart");

  if (cartCount) {
    cartCount.textContent = count;
  }

  if (floatingCount) {
    floatingCount.textContent = count;
  }

  if (floatingTotal) {
    floatingTotal.textContent = money(total);
  }

  if (floatingCart) {
    floatingCart.classList.toggle(
      "has-items",
      count > 0
    );
  }
}

/* =========================================================
   PRODUCT TABLE
========================================================= */

function getFilteredProducts() {
  const searchInput =
    document.querySelector("#product-search");

  const search =
    searchInput?.value
      ?.toLowerCase()
      .trim() || "";

  return products.filter((product) => {
    const categoryMatch =
      currentCategory === "all" ||
      product.category === currentCategory;

    const searchMatch =
      product.name
        .toLowerCase()
        .includes(search);

    return categoryMatch && searchMatch;
  });
}

function renderCategoryTabs() {
  const container =
    document.querySelector("#category-tabs");

  if (!container) return;

  container.innerHTML = categories
    .map((category) => {
      const label =
        category === "all"
          ? "All Products"
          : category;

      return `
        <button
          class="category-tab ${
            currentCategory === category
              ? "active"
              : ""
          }"
          data-category="${escapeHTML(category)}"
        >
          ${escapeHTML(label)}
        </button>
      `;
    })
    .join("");

  container
    .querySelectorAll(".category-tab")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          currentCategory =
            button.dataset.category;

          currentPage = 1;

          renderCatalogue();
        }
      );
    });
}

function renderProducts() {
  const tableBody =
    document.querySelector(
      "#product-table-body"
    );

  const catalogueCount =
    document.querySelector(
      "#catalogue-count"
    );

  if (!tableBody) return;

  const filteredProducts =
    getFilteredProducts();

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredProducts.length /
        PRODUCTS_PER_PAGE
    )
  );

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start =
    (currentPage - 1) *
    PRODUCTS_PER_PAGE;

  const visibleProducts =
    filteredProducts.slice(
      start,
      start + PRODUCTS_PER_PAGE
    );

  if (catalogueCount) {
    catalogueCount.textContent =
      `${filteredProducts.length} products`;
  }

  if (visibleProducts.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td
          colspan="6"
          class="empty-products"
        >
          <div class="empty-box">
            <span>✦</span>
            <h3>No products found</h3>
            <p>
              Try another search or category.
            </p>
          </div>
        </td>
      </tr>
    `;

    renderPagination(0);
    return;
  }

  tableBody.innerHTML =
    visibleProducts
      .map((product, index) => {
        const number =
          start + index + 1;

        const quantity =
          getQuantity(product.id);

        const isPriced =
          product.price !== null &&
          product.price !== undefined;

        return `
          <tr>

            <td class="number-cell">
              ${number}
            </td>

            <td class="product-cell">

              <div class="product-title">

                <span class="product-symbol">
                  ✦
                </span>

                <div>
                  <strong>
                    ${escapeHTML(product.name)}
                  </strong>

                  <small>
                    ${escapeHTML(product.category)}
                  </small>
                </div>

              </div>

            </td>

            <td>
              <span class="unit-pill">
                ${escapeHTML(product.unit)}
              </span>
            </td>

            <td class="price-cell">

              ${
                isPriced
                  ? `<strong>${money(product.price)}</strong>`
                  : `
                    <span class="request-price">
                      Price on request
                    </span>
                  `
              }

            </td>

            <td class="quantity-cell">

              ${
                isPriced && quantity > 0
                  ? `
                    <div class="table-quantity">

                      <button
                        class="table-quantity-btn"
                        data-action="minus"
                        data-id="${product.id}"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>

                      <span>
                        ${quantity}
                      </span>

                      <button
                        class="table-quantity-btn"
                        data-action="plus"
                        data-id="${product.id}"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>

                    </div>
                  `
                  : `
                    <span class="quantity-zero">
                      ${isPriced ? "—" : "—"}
                    </span>
                  `
              }

            </td>

            <td class="action-cell">

              ${
                !isPriced
                  ? `
                    <button
                      class="enquire-product"
                      data-id="${product.id}"
                    >
                      Enquire
                    </button>
                  `
                  : quantity === 0
                  ? `
                    <button
                      class="add-product"
                      data-id="${product.id}"
                    >
                      Add +
                    </button>
                  `
                  : `
                    <span class="added-label">
                      Added
                    </span>
                  `
              }

            </td>

          </tr>
        `;
      })
      .join("");

  /* Quantity controls */

  tableBody
    .querySelectorAll(
      ".table-quantity-btn"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const id =
            Number(button.dataset.id);

          const amount =
            button.dataset.action === "plus"
              ? 1
              : -1;

          changeQuantity(id, amount);
        }
      );
    });

  /* Add buttons */

  tableBody
    .querySelectorAll(".add-product")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          addToCart(
            Number(button.dataset.id)
          );
        }
      );
    });

  /* Enquiry buttons */

  tableBody
    .querySelectorAll(
      ".enquire-product"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const product =
            products.find(
              (item) =>
                item.id ===
                Number(
                  button.dataset.id
                )
            );

          if (!product) return;

          const message =
            `Hello Jothi Crackers!\n\n` +
            `I would like to enquire about:\n\n` +
            `${product.name}\n` +
            `Pack: ${product.unit}\n\n` +
            `Please share the price and availability.`;

          const url =
            `https://wa.me/${WHATSAPP_NUMBER}?text=` +
            encodeURIComponent(message);

          window.open(
            url,
            "_blank"
          );
        }
      );
    });

  renderPagination(totalPages);
}

/* =========================================================
   PAGINATION
========================================================= */

function renderPagination(totalPages) {
  const container =
    document.querySelector("#pagination");

  if (!container) return;

  if (totalPages <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = `
    <button
      class="page-arrow"
      data-page="${currentPage - 1}"
      ${currentPage === 1 ? "disabled" : ""}
    >
      ←
    </button>
  `;

  const maxButtons = 5;

  let startPage = Math.max(
    1,
    currentPage - 2
  );

  let endPage = Math.min(
    totalPages,
    startPage + maxButtons - 1
  );

  if (
    endPage - startPage <
    maxButtons - 1
  ) {
    startPage = Math.max(
      1,
      endPage - maxButtons + 1
    );
  }

  for (
    let page = startPage;
    page <= endPage;
    page++
  ) {
    html += `
      <button
        class="page-number ${
          page === currentPage
            ? "active"
            : ""
        }"
        data-page="${page}"
      >
        ${page}
      </button>
    `;
  }

  html += `
    <button
      class="page-arrow"
      data-page="${currentPage + 1}"
      ${
        currentPage === totalPages
          ? "disabled"
          : ""
      }
    >
      →
    </button>
  `;

  container.innerHTML = html;

  container
    .querySelectorAll(
      ".page-number, .page-arrow"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const page =
            Number(button.dataset.page);

          if (
            page < 1 ||
            page > totalPages
          ) {
            return;
          }

          currentPage = page;

          renderProducts();

          document
            .querySelector("#products")
            ?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
        }
      );
    });
}

/* =========================================================
   CART DRAWER
========================================================= */

function openCart() {
  const drawer =
    document.querySelector("#cart-drawer");

  const overlay =
    document.querySelector("#cart-overlay");

  drawer?.classList.add("open");
  overlay?.classList.add("open");

  document.body.classList.add(
    "cart-open"
  );

  renderCart();
}

function closeCart() {
  const drawer =
    document.querySelector("#cart-drawer");

  const overlay =
    document.querySelector("#cart-overlay");

  drawer?.classList.remove("open");
  overlay?.classList.remove("open");

  document.body.classList.remove(
    "cart-open"
  );
}

function renderCart() {
  const container =
    document.querySelector("#cart-items");

  const footer =
    document.querySelector("#cart-footer");

  const totalElement =
    document.querySelector("#cart-total");

  const countElement =
    document.querySelector("#cart-drawer-count");

  if (!container) return;

  const count = getCartCount();

  if (countElement) {
    countElement.textContent = count;
  }

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty-state">

        <div class="empty-cart-icon">
          🛒
        </div>

        <h3>
          Your cart is empty
        </h3>

        <p>
          Add your favourite crackers
          from our collection.
        </p>

        <button
          class="continue-shopping"
          id="continue-shopping"
        >
          Explore Collection
        </button>

      </div>
    `;

    footer?.classList.add("hidden");

    document
      .querySelector(
        "#continue-shopping"
      )
      ?.addEventListener(
        "click",
        () => {
          closeCart();

          document
            .querySelector("#products")
            ?.scrollIntoView({
              behavior: "smooth",
            });
        }
      );

    return;
  }

  footer?.classList.remove("hidden");

  container.innerHTML = cart
    .map(
      (item) => `
        <article class="cart-item">

          <div class="cart-item-top">

            <div class="cart-item-info">

              <div class="cart-item-icon">
                ✦
              </div>

              <div>

                <strong>
                  ${escapeHTML(item.name)}
                </strong>

                <small>
                  ${escapeHTML(item.unit)}
                </small>

                <span>
                  ${money(item.price)} each
                </span>

              </div>

            </div>

            <button
              class="remove-item"
              data-id="${item.id}"
              aria-label="Remove item"
            >
              ×
            </button>

          </div>

          <div class="cart-item-bottom">

            <div class="cart-quantity">

              <button
                class="cart-quantity-btn"
                data-action="minus"
                data-id="${item.id}"
              >
                −
              </button>

              <strong>
                ${item.quantity}
              </strong>

              <button
                class="cart-quantity-btn"
                data-action="plus"
                data-id="${item.id}"
              >
                +
              </button>

            </div>

            <strong class="cart-item-total">
              ${money(
                item.price * item.quantity
              )}
            </strong>

          </div>

        </article>
      `
    )
    .join("");

  if (totalElement) {
    totalElement.textContent =
      money(getCartTotal());
  }

  container
    .querySelectorAll(
      ".cart-quantity-btn"
    )
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          const id =
            Number(button.dataset.id);

          const amount =
            button.dataset.action === "plus"
              ? 1
              : -1;

          changeQuantity(id, amount);
        }
      );
    });

  container
    .querySelectorAll(".remove-item")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () => {
          removeFromCart(
            Number(button.dataset.id)
          );
        }
      );
    });
}

/* =========================================================
   ORDER MODAL
========================================================= */

function openOrderModal() {
  if (cart.length === 0) {
    openCart();
    return;
  }

  const modal =
    document.querySelector("#order-modal");

  modal?.classList.add("open");

  document.body.classList.add(
    "modal-open"
  );
}

function closeOrderModal() {
  const modal =
    document.querySelector("#order-modal");

  modal?.classList.remove("open");

  document.body.classList.remove(
    "modal-open"
  );
}

async function buildWhatsAppOrder() {
  const form =
    document.querySelector("#order-form");

  if (!form) return;

  const formData =
    new FormData(form);

  const name =
    formData.get("customerName")?.trim();

  const phone =
    formData.get("phone")?.trim();

  const orderType =
    formData.get("orderType");

  const address =
    formData.get("address")?.trim();

  const notes =
    formData.get("notes")?.trim();

  if (!name || !phone || !orderType) {
    alert(
      "Please fill in your name, phone number and order type."
    );

    return;
  }

  if (
    orderType === "Delivery" &&
    !address
  ) {
    alert(
      "Please enter your delivery address."
    );

    return;
  }

  if (cart.length === 0) {
    alert(
      "Your cart is empty."
    );

    closeOrderModal();
    return;
  }

  const submitButton =
    document.querySelector(
      ".send-whatsapp-final"
    );

  if (submitButton) {
    submitButton.disabled = true;

    submitButton.innerHTML =
      `<span>◉</span> Saving Order...`;
  }

  try {
    /*
      -------------------------------------------------------
      STEP 1
      Prepare the cart for the secure Supabase RPC.

      IMPORTANT:
      We send ONLY product IDs and quantities.

      The database will get the latest product prices
      itself. Browser prices are never trusted.
      -------------------------------------------------------
    */

    const rpcItems =
      cart.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));

    /*
      -------------------------------------------------------
      STEP 2
      Create the order through the secure database
      function.

      The database:
      - validates customer details
      - checks products
      - checks current prices
      - calculates subtotals
      - calculates total
      - creates order_items
      - saves the final total
      -------------------------------------------------------
    */

    const {
      data: result,
      error: rpcError,
    } = await supabase.rpc(
      "create_public_order",
      {
        p_customer_name:
          name,

        p_customer_phone:
          phone,

        p_fulfillment_type:
          orderType === "Delivery"
            ? "delivery"
            : "pickup",

        p_address:
          orderType === "Delivery"
            ? address
            : null,

        p_notes:
          notes || null,

        p_items:
          rpcItems,
      }
    );

    if (rpcError) {
      console.error(
        "Secure order creation error:",
        rpcError
      );

      throw new Error(
        rpcError.message ||
        "Unable to save your order."
      );
    }

    /*
      -------------------------------------------------------
      STEP 3
      Make sure the database returned a valid order.
      -------------------------------------------------------
    */

    if (
      !result ||
      !result.success ||
      !result.order_id
    ) {
      console.error(
        "Unexpected RPC response:",
        result
      );

      throw new Error(
        "The order could not be confirmed. Please try again."
      );
    }

    const orderId =
      result.order_id;

    const verifiedTotal =
      Number(
        result.total_amount
      );

    /*
      -------------------------------------------------------
      STEP 4
      Build WhatsApp message.

      NOTE:
      The total comes from the database.

      Product names/prices below are refreshed from
      Supabase so the WhatsApp message reflects the
      latest catalogue data.
      -------------------------------------------------------
    */

    const productIds =
      cart.map(
        (item) => item.id
      );

    const {
      data: latestProducts,
      error: latestProductsError,
    } = await supabase
      .from("products")
      .select(
        "id, name, unit, price"
      )
      .in(
        "id",
        productIds
      );

    /*
      This SELECT is allowed publicly only for active
      products through the existing RLS policy.
    */

    if (latestProductsError) {
      console.error(
        "Product refresh error:",
        latestProductsError
      );

      throw new Error(
        "Order was saved, but product details could not be prepared for WhatsApp."
      );
    }

    const messageItems =
      cart.map((cartItem) => {
        const product =
          latestProducts?.find(
            (item) =>
              item.id ===
              cartItem.id
          );

        if (!product) {
          throw new Error(
            `"${cartItem.name}" could not be found.`
          );
        }

        const price =
          Number(product.price);

        const subtotal =
          price *
          cartItem.quantity;

        return {
          name:
            product.name,

          unit:
            product.unit,

          price,

          quantity:
            cartItem.quantity,

          subtotal,
        };
      });

    /*
      -------------------------------------------------------
      STEP 5
      Build WhatsApp message.
      -------------------------------------------------------
    */

    let message =
      "🎆 JOTHI CRACKERS — ORDER\n\n";

    message +=
      `Order ID: #${orderId}\n`;

    message +=
      `Customer: ${name}\n`;

    message +=
      `Phone: ${phone}\n`;

    message +=
      `Order Type: ${orderType}\n`;

    if (
      orderType === "Delivery"
    ) {
      message +=
        `Address: ${address}\n`;
    }

    message +=
      "\n━━━━━━━━━━━━━━\n";

    message +=
      "ORDER ITEMS\n";

    message +=
      "━━━━━━━━━━━━━━\n\n";

    messageItems.forEach(
      (item, index) => {
        message +=
          `${index + 1}. ${item.name}\n`;

        message +=
          `   Pack: ${item.unit}\n`;

        message +=
          `   Quantity: ${item.quantity}\n`;

        message +=
          `   Price: ${money(item.price)}\n`;

        message +=
          `   Subtotal: ${money(item.subtotal)}\n\n`;
      }
    );

    message +=
      "━━━━━━━━━━━━━━\n";

    message +=
      `TOTAL: ${money(verifiedTotal)}\n`;

    message +=
      "━━━━━━━━━━━━━━\n";

    if (notes) {
      message +=
        `\nNotes: ${notes}\n`;
    }

    message +=
      `\nOrder ID: #${orderId}`;

    message +=
      "\n\nPlease confirm availability and order details. Thank you!";

    /*
      -------------------------------------------------------
      STEP 6
      Open WhatsApp only after the secure database
      order has been successfully created.
      -------------------------------------------------------
    */

    const whatsappURL =
      `https://wa.me/${WHATSAPP_NUMBER}?text=` +
      encodeURIComponent(
        message
      );

    window.open(
      whatsappURL,
      "_blank"
    );

    /*
      -------------------------------------------------------
      STEP 7
      Clear cart and close modal.
      -------------------------------------------------------
    */

    clearCart();

    closeOrderModal();

    alert(
      `Order #${orderId} saved successfully!`
    );

  } catch (error) {
    console.error(
      "Order submission failed:",
      error
    );

    alert(
      error.message ||
      "Something went wrong while placing your order. Please try again."
    );

  } finally {
    if (submitButton) {
      submitButton.disabled =
        false;

      submitButton.innerHTML =
        `<span>◉</span> Send Order on WhatsApp`;
    }
  }
}

/* =========================================================
   EVERYTHING UPDATE
========================================================= */

function updateEverything() {
  updateCartUI();
  renderProducts();
  renderCart();
}

/* =========================================================
   MAIN HTML
========================================================= */

app.innerHTML = `
  <div class="site">

    <div class="stars"></div>

    <div class="firework firework-one"></div>
    <div class="firework firework-two"></div>
    <div class="firework firework-three"></div>
    <div class="firework firework-four"></div>

    <!-- NAVBAR -->

    <header class="navbar">

      <a
        href="#home"
        class="brand"
      >
        <span class="brand-icon">
          ✦
        </span>

        <div class="brand-text">
          <strong>JOTHI</strong>
          <span>CRACKERS</span>
        </div>
      </a>

      <nav class="desktop-nav">
        <a href="#home">Home</a>
        <a href="#legacy">Our Legacy</a>
        <a href="#products">Collection</a>
        <a href="#contact">Contact</a>
      </nav>

      <button
        class="cart-button"
        id="cart-button"
      >
        <span>🛒</span>

        <span class="cart-label">
          Cart
        </span>

        <b id="cart-count">
          0
        </b>
      </button>

    </header>

    <main>

      <!-- HERO -->

      <section
        id="home"
        class="hero"
      >

        <div class="hero-content">

          <div class="hero-eyebrow">
            <span></span>
            60+ YEARS OF LEGACY
            <span></span>
          </div>

          <h1>
            Celebrating
            <br>
            <em>Generations.</em>
          </h1>

          <h2>
            Lighting Vellore.
          </h2>

          <p>
            A family legacy of celebration,
            tradition and unforgettable
            moments — carried forward
            for more than six decades.
          </p>

          <div class="hero-actions">

            <a
              href="#products"
              class="gold-button"
            >
              Explore Collection
              <span>→</span>
            </a>

            <a
              href="#legacy"
              class="outline-button"
            >
              Discover Our Story
            </a>

          </div>

          <div class="hero-stats">

            <div>
              <strong>60+</strong>
              <span>Years of Legacy</span>
            </div>

            <div>
              <strong>176</strong>
              <span>Products</span>
            </div>

            <div>
              <strong>1</strong>
              <span>Family Tradition</span>
            </div>

          </div>

        </div>

        <div class="hero-orbit">

          <div class="orbit-ring"></div>

          <div class="hero-spark spark-one">
            ✦
          </div>

          <div class="hero-spark spark-two">
            ✧
          </div>

          <div class="hero-spark spark-three">
            ✦
          </div>

          <div class="hero-burst">
            ✦
          </div>

        </div>

      </section>

      <!-- LEGACY -->

      <section
        id="legacy"
        class="section legacy-section"
      >

        <div class="section-intro">

          <span class="section-label">
            OUR STORY
          </span>

          <h2>
            More Than A Business.
            <br>
            <em>A Family Legacy.</em>
          </h2>

          <p>
            Six decades of family,
            tradition and celebration.
          </p>

        </div>

        <div class="legacy-layout">

          <div class="owner-photo">

            <div class="photo-frame">

              <img
                src="/images/dad.jpeg"
                alt="Sankar J, Proprietor of Jothi Crackers"
              />

              <div class="photo-caption">

                <strong>
                  Sankar J
                </strong>

                <span>
                  Proprietor · Jothi Crackers
                </span>

              </div>

            </div>

          </div>

          <div class="legacy-copy">

            <span class="gold-small">
              THE JOTHI STORY
            </span>

            <h3>
              A name carried
              <br>
              <em>through generations.</em>
            </h3>

            <p>
              Jothi Crackers is a family-run
              fireworks business in Vellore,
              carrying a legacy spanning more
              than 60 years.
            </p>

            <p>
              Built through generations of
              family dedication, Jothi continues
              to bring customers a wide variety
              of crackers for celebrations,
              festivals and special occasions.
            </p>

            <div class="legacy-line"></div>

            <div class="legacy-signature">

              <span>
                JOTHI CRACKERS
              </span>

              <small>
                Celebrating Generations.
                Lighting Vellore.
              </small>

            </div>

          </div>

        </div>

      </section>

      <!-- COLLECTION INTRO -->

      <section
        class="category-showcase"
      >

        <div class="section-intro center">

          <span class="section-label">
            THE COLLECTION
          </span>

          <h2>
            Find Your
            <br>
            <em>Celebration.</em>
          </h2>

          <p>
            Browse our complete collection
            of crackers and celebration
            essentials.
          </p>

        </div>

      </section>
      
      <!-- LOCAL SEO CONTENT -->

      <section class="local-seo-section" id="vellore-crackers">

        <div class="local-seo-content">

          <span class="section-label">
            YOUR LOCAL CELEBRATION STORE
          </span>

          <h2>
            Crackers Shop in
            <em>Vellore</em>
          </h2>

          <p>
            Looking for crackers in Vellore?
            Jothi Crackers is a family-run retail
            and wholesale crackers business located
            in Jabrapet, Vellore, Tamil Nadu.
            With more than 60 years of family legacy,
            we bring a wide collection of crackers
            for festivals, celebrations and special
            occasions.
          </p>

          <p>
            Visit our store at Vanjoor Jabrapet
            Koot Road, Jabrapet, Vellore – 632006,
            to explore our collection. Browse the
            catalogue, enquire about products and
            connect with us directly on WhatsApp.
          </p>

          <div class="local-seo-details">

            <div>
              <span class="local-seo-label">
                LOCATION
              </span>

              <strong>
                Jabrapet, Vellore
              </strong>
            </div>

            <div>
              <span class="local-seo-label">
                BUSINESS
              </span>

              <strong>
                Retail & Wholesale
              </strong>
            </div>

            <div>
              <span class="local-seo-label">
                LEGACY
              </span>

              <strong>
                60+ Years
              </strong>
            </div>

          </div>

          <div class="local-seo-actions">

            <a
              href="#products"
              class="gold-button"
            >
              Explore Our Catalogue →
            </a>

            <a
              href="https://wa.me/${WHATSAPP_NUMBER}"
              target="_blank"
              rel="noopener noreferrer"
              class="outline-button"
            >
              Enquire on WhatsApp
            </a>

            <a
              href="${MAPS_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="outline-button"
            >
              Get Directions
            </a>

          </div>

        </div>

      </section>


      <!-- PRODUCTS -->

      <section
        id="products"
        class="products-section"
      >

        <div class="catalogue-box">

          <div class="catalogue-top">

            <div>

              <span class="gold-small">
                JOTHI COLLECTION
              </span>

              <h2>
                Crackers Catalogue
              </h2>

            </div>

            <div class="catalogue-count">

              <strong id="catalogue-count">
                176 products
              </strong>

              <span>
                Updated collection
              </span>

            </div>

          </div>

          <div class="search-box">

            <span>⌕</span>

            <input
              id="product-search"
              type="text"
              placeholder="Search crackers, sparklers, rockets..."
            />

          </div>

          <div
            id="category-tabs"
            class="category-tabs"
          ></div>

          <div class="table-container">

            <table>

              <thead>

                <tr>
                  <th>#</th>
                  <th>PRODUCT</th>
                  <th>PACK / UNIT</th>
                  <th>PRICE</th>
                  <th>QTY</th>
                  <th>ACTION</th>
                </tr>

              </thead>

              <tbody
                id="product-table-body"
              ></tbody>

            </table>

          </div>

          <div
            id="pagination"
            class="pagination"
          ></div>

        </div>

      </section>

      <!-- CONTACT -->

      <section
        id="contact"
        class="contact-section section"
      >

        <div class="contact-inner">

          <span class="section-label">
            VISIT JOTHI
          </span>

          <h2>
            Let's
            <em>Celebrate.</em>
          </h2>

          <p>
            Vanjoor Jabrapet Koot Road,
            <br>
            Jabrapet, Vellore – 632006,
            <br>
            Tamil Nadu, India
          </p>

          <div class="contact-actions">

            <a
              href="https://wa.me/${WHATSAPP_NUMBER}"
              target="_blank"
              rel="noopener noreferrer"
              class="whatsapp-button"
            >
              <span>◉</span>
              Chat on WhatsApp
            </a>

            <a
              href="${MAPS_URL}"
              target="_blank"
              rel="noopener noreferrer"
              class="map-button"
            >
              <span>⌖</span>
              Find Us on Maps
            </a>

          </div>

        </div>

      </section>

    </main>

    
      <!-- FAQ SECTION -->

      <section class="faq-section" id="faq">
        <div class="faq-container">

          <span class="section-label">GOT QUESTIONS?</span>

          <h2>Frequently Asked <em>Questions</em></h2>

          <p class="faq-intro">
            Everything you need to know about buying crackers from Jothi Crackers in Vellore.
          </p>

          <div class="faq-list">

            <details class="faq-item">
              <summary>Where can I buy crackers in Vellore?</summary>
              <p>
                You can visit Jothi Crackers at Vanjoor Jabrapet Koot Road,
                Jabrapet, Vellore – 632006. We offer retail and wholesale crackers.
              </p>
            </details>

            <details class="faq-item">
              <summary>Does Jothi Crackers offer wholesale crackers?</summary>
              <p>
                Yes. Jothi Crackers offers both retail and wholesale crackers.
                Contact us on WhatsApp to enquire about availability and pricing.
              </p>
            </details>

            <details class="faq-item">
              <summary>Where is Jothi Crackers located?</summary>
              <p>
                Our shop is located at Vanjoor Jabrapet Koot Road,
                Jabrapet, Vellore – 632006, Tamil Nadu.
              </p>
            </details>

            <details class="faq-item">
              <summary>How can I order crackers through WhatsApp?</summary>
              <p>
                Browse our online catalogue, select the products you are interested
                in and contact us through WhatsApp to enquire about your order.
              </p>
            </details>

            <details class="faq-item">
              <summary>Does Jothi Crackers offer budget-friendly and premium crackers?</summary>
              <p>
                Yes. We offer a range of crackers to suit different budgets,
                from budget-friendly options to premium selections.
              </p>
            </details>

            <details class="faq-item">
              <summary>How long has Jothi Crackers been in business?</summary>
              <p>
                Jothi Crackers has a family legacy of more than 60 years.
              </p>
            </details>

          </div>
        </div>
      </section>

    
    <!-- FOOTER -->

    <footer>

      <div class="footer-brand">

        <strong>
          JOTHI CRACKERS
        </strong>

        <span>
          Celebrating Generations.
          Lighting Vellore.
        </span>

      </div>

      <div class="footer-right">

        <span>
          Vellore, Tamil Nadu
        </span>

        <span>
          © ${new Date().getFullYear()}
          Jothi Crackers
        </span>

      </div>

    </footer>

    <!-- FLOATING CART -->

    <button
      class="floating-cart"
      id="floating-cart"
    >

      <span class="floating-cart-icon">
        🛒
      </span>

      <div>

        <strong>
          Your Cart
        </strong>

        <small>
          <span id="floating-cart-count">
            0
          </span>
          items ·
          <span id="floating-cart-total">
            ₹0
          </span>
        </small>

      </div>

      <b>
        →
      </b>

    </button>

    <!-- CART OVERLAY -->

    <div
      class="cart-overlay"
      id="cart-overlay"
    ></div>

    <!-- CART DRAWER -->

    <aside
      class="cart-drawer"
      id="cart-drawer"
    >

      <div class="cart-header">

        <div>

          <span class="gold-small">
            JOTHI COLLECTION
          </span>

          <h2>
            Your Cart
          </h2>

          <small>
            <span id="cart-drawer-count">
              0
            </span>
            items selected
          </small>

        </div>

        <button
          class="cart-close"
          id="cart-close"
        >
          ×
        </button>

      </div>

      <div
        class="cart-items"
        id="cart-items"
      ></div>

      <div
        class="cart-footer"
        id="cart-footer"
      >

        <div class="cart-total-row">

          <span>
            Grand Total
          </span>

          <strong id="cart-total">
            ₹0
          </strong>

        </div>

        <button
          class="whatsapp-order"
          id="whatsapp-order"
        >
          <span>◉</span>
          Continue to Order
        </button>

        <button
          class="clear-cart"
          id="clear-cart"
        >
          Clear Cart
        </button>

      </div>

    </aside>

    <!-- ORDER MODAL -->

    <div
      class="order-modal"
      id="order-modal"
    >

      <div
        class="order-modal-backdrop"
        id="order-modal-backdrop"
      ></div>

      <div class="order-modal-card">

        <div class="order-modal-header">

          <div>

            <span class="gold-small">
              JOTHI CRACKERS
            </span>

            <h2>
              Order Details
            </h2>

            <p>
              Tell us how you'd like to receive your order.
            </p>

          </div>

          <button
            class="order-modal-close"
            id="order-modal-close"
          >
            ×
          </button>

        </div>

        <form
          id="order-form"
          class="order-form"
        >

          <label>
            Your Name
            <input
              type="text"
              name="customerName"
              placeholder="Enter your name"
              required
            />
          </label>

          <label>
            Phone Number
            <input
              type="tel"
              name="phone"
              placeholder="Enter your phone number"
              required
            />
          </label>

          <label>
            Order Type

            <select
              name="orderType"
              id="order-type"
              required
            >
              <option value="">
                Select
              </option>

              <option value="Pickup">
                Pickup from store
              </option>

              <option value="Delivery">
                Delivery
              </option>
            </select>

          </label>

          <label
            id="address-field"
            class="hidden"
          >
            Delivery Address

            <textarea
              name="address"
              rows="3"
              placeholder="Enter your complete address"
            ></textarea>

          </label>

          <label>
            Additional Notes

            <textarea
              name="notes"
              rows="3"
              placeholder="Any special requirements?"
            ></textarea>

          </label>

          <div class="order-summary">

            <span>
              Order Total
            </span>

            <strong id="order-modal-total">
              ₹0
            </strong>

          </div>

          <button
            type="submit"
            class="send-whatsapp-final"
          >
            <span>◉</span>
            Send Order on WhatsApp
          </button>

        </form>

      </div>

    </div>

  </div>
`;

/* =========================================================
   EVENT LISTENERS
========================================================= */

const searchInput =
  document.querySelector(
    "#product-search"
  );

searchInput?.addEventListener(
  "input",
  () => {
    currentPage = 1;
    renderProducts();
  }
);

/* Cart */

document
  .querySelector("#cart-button")
  ?.addEventListener(
    "click",
    openCart
  );

document
  .querySelector("#floating-cart")
  ?.addEventListener(
    "click",
    openCart
  );

document
  .querySelector("#cart-close")
  ?.addEventListener(
    "click",
    closeCart
  );

document
  .querySelector("#cart-overlay")
  ?.addEventListener(
    "click",
    closeCart
  );

/* Order */

document
  .querySelector("#whatsapp-order")
  ?.addEventListener(
    "click",
    () => {
      const total =
        document.querySelector(
          "#order-modal-total"
        );

      if (total) {
        total.textContent =
          money(getCartTotal());
      }

      openOrderModal();
    }
  );

document
  .querySelector("#order-modal-close")
  ?.addEventListener(
    "click",
    closeOrderModal
  );

document
  .querySelector("#order-modal-backdrop")
  ?.addEventListener(
    "click",
    closeOrderModal
  );

document
  .querySelector("#clear-cart")
  ?.addEventListener(
    "click",
    () => {
      if (cart.length === 0) return;

      const confirmed =
        confirm(
          "Are you sure you want to clear your cart?"
        );

      if (confirmed) {
        clearCart();
      }
    }
  );

/* Delivery field */

const orderType =
  document.querySelector("#order-type");

const addressField =
  document.querySelector("#address-field");

orderType?.addEventListener(
  "change",
  () => {
    const isDelivery =
      orderType.value === "Delivery";

    addressField?.classList.toggle(
      "hidden",
      !isDelivery
    );

    const addressInput =
      addressField?.querySelector(
        "textarea"
      );

    if (addressInput) {
      addressInput.required =
        isDelivery;
    }
  }
);

/* Order form */

document
  .querySelector("#order-form")
  ?.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();

      await buildWhatsAppOrder();
    }
  );

/* =========================================================
   INITIAL RENDER
========================================================= */

async function initializeApp() {
  const loaded = await loadProducts();

  if (!loaded) {
    return;
  }

  renderCategoryTabs();
  renderProducts();
  updateCartUI();
  renderCart();
}

initializeApp();
