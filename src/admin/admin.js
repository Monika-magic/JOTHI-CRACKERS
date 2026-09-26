import "../style.css";
import { supabase } from "../supabase.js";

const app = document.querySelector("#app");

let currentProfile = null;
let products = [];

async function checkAdminSession() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    showLoginPage();
    return;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", session.user.id)
    .single();

  if (
    error ||
    !profile ||
    profile.role !== "admin"
  ) {
    await supabase.auth.signOut();
    showLoginPage("You do not have admin access.");
    return;
  }

  currentProfile = profile;

  await showAdminDashboard();
}

function showLoginPage(errorText = "") {
  app.innerHTML = `
    <div class="admin-page">
      <div class="admin-card">

        <div class="admin-logo">✦</div>

        <span class="admin-label">
          JOTHI CRACKERS
        </span>

        <h1>Admin Login</h1>

        <p class="admin-subtitle">
          Manage your products, prices and orders.
        </p>

        <form id="admin-login-form">

          <label>
            Email

            <input
              type="email"
              id="admin-email"
              placeholder="Enter admin email"
              required
            />
          </label>

          <label>
            Password

            <input
              type="password"
              id="admin-password"
              placeholder="Enter password"
              required
            />
          </label>

          <button
            type="submit"
            id="admin-login-button"
          >
            Sign In
          </button>

          <p
            id="admin-error"
            class="admin-error"
          >
            ${errorText}
          </p>

        </form>

      </div>
    </div>
  `;

  const form =
    document.querySelector("#admin-login-form");

  const errorMessage =
    document.querySelector("#admin-error");

  const loginButton =
    document.querySelector("#admin-login-button");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    errorMessage.textContent = "";

    const email =
      document
        .querySelector("#admin-email")
        .value
        .trim();

    const password =
      document.querySelector("#admin-password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (error) {
      console.error("Login error:", error);

      errorMessage.textContent =
        "Invalid email or password.";

      loginButton.disabled = false;
      loginButton.textContent = "Sign In";

      return;
    }

    const user = data.user;

    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .single();

    if (
      profileError ||
      !profile ||
      profile.role !== "admin"
    ) {
      await supabase.auth.signOut();

      errorMessage.textContent =
        "You do not have admin access.";

      loginButton.disabled = false;
      loginButton.textContent = "Sign In";

      return;
    }

    currentProfile = profile;

    await showAdminDashboard();
  });
}

async function showAdminDashboard() {
  app.innerHTML = `
    <div class="admin-dashboard">

      <aside class="admin-sidebar">

        <div class="admin-brand">
          <div class="admin-brand-icon">
            ✦
          </div>

          <div>
            <strong>JOTHI</strong>
            <span>CRACKERS</span>
          </div>
        </div>

        <nav class="admin-nav">

          <button
            class="admin-nav-item active"
            data-section="dashboard"
          >
            <span>▦</span>
            Dashboard
          </button>

          <button
            class="admin-nav-item"
            data-section="products"
          >
            <span>◈</span>
            Products
          </button>

          <button
            class="admin-nav-item"
            data-section="categories"
          >
            <span>◇</span>
            Categories
          </button>

          <button
            class="admin-nav-item"
            data-section="orders"
          >
            <span>▤</span>
            Orders
          </button>

        </nav>

        <div class="admin-sidebar-bottom">

          <div class="admin-user">
            <div class="admin-avatar">
              ${(currentProfile?.full_name || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                ${currentProfile?.full_name || "Admin"}
              </strong>

              <span>
                Administrator
              </span>
            </div>
          </div>

          <button
            id="admin-logout"
            class="admin-logout"
          >
            ↪ Sign Out
          </button>

        </div>

      </aside>

      <main class="admin-main">

        <header class="admin-topbar">

          <div>
            <span class="admin-eyebrow">
              JOTHI CRACKERS
            </span>

            <h1 id="admin-page-title">
              Dashboard
            </h1>
          </div>

          <a
            href="/"
            target="_blank"
            class="admin-view-site"
          >
            View Website ↗
          </a>

        </header>

        <section
          id="admin-content"
          class="admin-content"
        >
          <div class="admin-loading">
            Loading dashboard...
          </div>
        </section>

      </main>

    </div>
  `;

  setupNavigation();

  document
    .querySelector("#admin-logout")
    .addEventListener("click", async () => {
      await supabase.auth.signOut();
      showLoginPage();
    });

  await loadDashboard();
}

function setupNavigation() {
  const navItems =
    document.querySelectorAll(
      ".admin-nav-item"
    );

  navItems.forEach((item) => {
    item.addEventListener("click", async () => {
      navItems.forEach((nav) => {
        nav.classList.remove("active");
      });

      item.classList.add("active");

      const section =
        item.dataset.section;

      if (section === "dashboard") {
        document.querySelector(
          "#admin-page-title"
        ).textContent = "Dashboard";

        await loadDashboard();
      }

      if (section === "products") {
        document.querySelector(
          "#admin-page-title"
        ).textContent = "Products";

        await loadProductsSection();
      }

      if (section === "categories") {
        document.querySelector(
          "#admin-page-title"
        ).textContent = "Categories";

        await loadCategoriesSection();
      }

      if (section === "orders") {
        document.querySelector(
          "#admin-page-title"
        ).textContent = "Orders";

        await loadOrdersSection();
      }
    });
  });
}

/* =========================================================
   BUSINESS INTELLIGENCE DASHBOARD
   ========================================================= */

async function loadDashboard() {
  const content =
    document.querySelector("#admin-content");

  content.innerHTML = `
    <div class="admin-dashboard-page">

      <!-- HEADER -->
      <div class="admin-dashboard-heading">

        <div>
          <span class="admin-dashboard-eyebrow">
            JOTHI CRACKERS
          </span>

          <h2>
            Business Dashboard
          </h2>

          <p>
            Overview of your orders, sales and customer activity.
          </p>
        </div>

        <button
          id="dashboard-refresh"
          class="admin-refresh-button"
        >
          ↻ Refresh
        </button>

      </div>


      <!-- KPI CARDS -->
      <div class="admin-dashboard-stats">

        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">₹</div>

          <div>
            <span class="admin-stat-label">
              Today's Sales
            </span>

            <strong id="today-sales">
              ₹0
            </strong>

            <small>
              From today's orders
            </small>
          </div>
        </div>


        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">▣</div>

          <div>
            <span class="admin-stat-label">
              Today's Orders
            </span>

            <strong id="today-orders">
              0
            </strong>

            <small>
              Orders received today
            </small>
          </div>
        </div>


        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">◷</div>

          <div>
            <span class="admin-stat-label">
              Pending Orders
            </span>

            <strong id="pending-orders">
              0
            </strong>

            <small>
              Need attention
            </small>
          </div>
        </div>


        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">✓</div>

          <div>
            <span class="admin-stat-label">
              Completed Orders
            </span>

            <strong id="completed-orders">
              0
            </strong>

            <small>
              Successfully completed
            </small>
          </div>
        </div>


        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">Σ</div>

          <div>
            <span class="admin-stat-label">
              Total Sales
            </span>

            <strong id="total-sales">
              ₹0
            </strong>

            <small>
              All recorded orders
            </small>
          </div>
        </div>


        <div class="admin-dashboard-stat-card">
          <div class="admin-stat-icon">◎</div>

          <div>
            <span class="admin-stat-label">
              Average Order
            </span>

            <strong id="average-order">
              ₹0
            </strong>

            <small>
              Average order value
            </small>
          </div>
        </div>

      </div>


      <!-- MAIN GRID -->
      <div class="admin-dashboard-grid">


        <!-- SALES OVERVIEW -->
        <div class="admin-section-card admin-dashboard-large-card">

          <div class="admin-section-heading">

            <div>
              <span>PERFORMANCE</span>

              <h3>
                Sales Overview
              </h3>
            </div>

            <span
              id="sales-overview-label"
              class="admin-count"
            >
              All orders
            </span>

          </div>

          <div
            id="sales-overview"
            class="admin-sales-overview"
          >
            <div class="admin-loading">
              Loading sales data...
            </div>
          </div>

        </div>


        <!-- ORDER TYPES -->
        <div class="admin-section-card">

          <div class="admin-section-heading">

            <div>
              <span>FULFILLMENT</span>

              <h3>
                Pickup vs Delivery
              </h3>
            </div>

          </div>

          <div
            id="order-type-overview"
            class="admin-order-type-overview"
          >
            <div class="admin-loading">
              Loading...
            </div>
          </div>

        </div>


        <!-- BEST SELLING -->
        <div class="admin-section-card admin-dashboard-large-card">

          <div class="admin-section-heading">

            <div>
              <span>PRODUCTS</span>

              <h3>
                Best-Selling Products
              </h3>
            </div>

            <span
              id="best-products-label"
              class="admin-count"
            >
              Top products
            </span>

          </div>

          <div
            id="best-products"
            class="admin-best-products"
          >
            <div class="admin-loading">
              Loading product data...
            </div>
          </div>

        </div>


        <!-- RECENT ORDERS -->
        <div class="admin-section-card">

          <div class="admin-section-heading">

            <div>
              <span>ORDERS</span>

              <h3>
                Recent Orders
              </h3>
            </div>

            <button
              id="dashboard-view-orders"
              class="admin-edit-button"
            >
              View All
            </button>

          </div>

          <div
            id="dashboard-recent-orders"
            class="admin-recent-orders"
          >
            <div class="admin-loading">
              Loading orders...
            </div>
          </div>

        </div>


      </div>

    </div>
  `;


  /* =========================================================
     HELPERS
     ========================================================= */

  function money(value) {
    return `₹${Number(value || 0).toLocaleString(
      "en-IN",
      {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }
    )}`;
  }


  function formatDate(dateString) {
    if (!dateString) return "—";

    const date =
      new Date(dateString);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "—";
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }


  function isToday(dateString) {
    if (!dateString) return false;

    const date =
      new Date(dateString);

    const now =
      new Date();

    return (
      date.getFullYear() ===
        now.getFullYear() &&
      date.getMonth() ===
        now.getMonth() &&
      date.getDate() ===
        now.getDate()
    );
  }


  function statusClass(status) {
    return `
      admin-status
      admin-status-${escapeAttribute(
        status || "pending"
      )}
    `;
  }


  function statusText(status) {
    return formatOrderStatus(
      status || "pending"
    );
  }


  /* =========================================================
     LOAD DASHBOARD DATA
     ========================================================= */

  async function loadDashboardData() {

    const [
      ordersResult,
      itemsResult,
    ] = await Promise.all([

      supabase
        .from("orders")
        .select(`
          id,
          customer_name,
          customer_phone,
          fulfillment_type,
          total_amount,
          status,
          created_at
        `)
        .order(
          "created_at",
          {
            ascending: false,
          }
        ),

      supabase
        .from("order_items")
        .select(`
          id,
          order_id,
          product_id,
          product_name,
          unit,
          price,
          quantity,
          subtotal
        `)
        .order(
          "created_at",
          {
            ascending: false,
          }
        ),

    ]);


    if (ordersResult.error) {

      console.error(
        "Dashboard orders error:",
        ordersResult.error
      );

      showGlobalAdminToast(
        "Unable to load dashboard orders.",
        "error"
      );

      return;

    }


    if (itemsResult.error) {

      console.error(
        "Dashboard items error:",
        itemsResult.error
      );

      showGlobalAdminToast(
        "Unable to load product sales data.",
        "error"
      );

      return;

    }


    const orders =
      ordersResult.data || [];

    const orderItems =
      itemsResult.data || [];


    /* =======================================================
       BASIC CALCULATIONS
       ======================================================= */

    const todayOrders =
      orders.filter(
        (order) =>
          isToday(
            order.created_at
          )
      );


    const todaySales =
      todayOrders.reduce(
        (
          total,
          order
        ) =>
          total +
          Number(
            order.total_amount || 0
          ),
        0
      );


    const pendingOrders =
      orders.filter(
        (order) =>
          order.status ===
          "pending"
      ).length;


    const completedOrders =
      orders.filter(
        (order) =>
          order.status ===
          "completed"
      ).length;


    const totalSales =
      orders.reduce(
        (
          total,
          order
        ) =>
          total +
          Number(
            order.total_amount || 0
          ),
        0
      );


    const averageOrder =
      orders.length
        ? totalSales /
          orders.length
        : 0;


    /* =======================================================
       UPDATE KPI CARDS
       ======================================================= */

    document.querySelector(
      "#today-sales"
    ).textContent =
      money(todaySales);


    document.querySelector(
      "#today-orders"
    ).textContent =
      todayOrders.length;


    document.querySelector(
      "#pending-orders"
    ).textContent =
      pendingOrders;


    document.querySelector(
      "#completed-orders"
    ).textContent =
      completedOrders;


    document.querySelector(
      "#total-sales"
    ).textContent =
      money(totalSales);


    document.querySelector(
      "#average-order"
    ).textContent =
      money(averageOrder);


    /* =======================================================
       PICKUP VS DELIVERY
       ======================================================= */

    const pickupCount =
      orders.filter(
        (order) =>
          order.fulfillment_type ===
          "pickup"
      ).length;


    const deliveryCount =
      orders.filter(
        (order) =>
          order.fulfillment_type ===
          "delivery"
      ).length;


    const totalFulfillment =
      pickupCount +
      deliveryCount;


    const pickupPercentage =
      totalFulfillment
        ? Math.round(
            (pickupCount /
              totalFulfillment) *
              100
          )
        : 0;


    const deliveryPercentage =
      totalFulfillment
        ? Math.round(
            (deliveryCount /
              totalFulfillment) *
              100
          )
        : 0;


    document.querySelector(
      "#order-type-overview"
    ).innerHTML = `

      <div class="admin-fulfillment-stat">

        <div class="admin-fulfillment-top">

          <span>
            🛍 Pickup
          </span>

          <strong>
            ${pickupCount}
          </strong>

        </div>

        <div class="admin-progress">

          <div
            class="admin-progress-fill"
            style="width:${pickupPercentage}%"
          ></div>

        </div>

        <small>
          ${pickupPercentage}% of orders
        </small>

      </div>


      <div class="admin-fulfillment-stat">

        <div class="admin-fulfillment-top">

          <span>
            🚚 Delivery
          </span>

          <strong>
            ${deliveryCount}
          </strong>

        </div>

        <div class="admin-progress">

          <div
            class="admin-progress-fill"
            style="width:${deliveryPercentage}%"
          ></div>

        </div>

        <small>
          ${deliveryPercentage}% of orders
        </small>

      </div>

    `;


    /* =======================================================
       SALES OVERVIEW
       ======================================================= */

    const salesByDay = {};

    orders.forEach(
      (order) => {

        const date =
          new Date(
            order.created_at
          );

        const key =
          date.toLocaleDateString(
            "en-IN",
            {
              day: "2-digit",
              month: "short",
            }
          );

        if (!salesByDay[key]) {
          salesByDay[key] = {
            sales: 0,
            orders: 0,
          };
        }

        salesByDay[key].sales +=
          Number(
            order.total_amount || 0
          );

        salesByDay[key].orders++;

      }
    );


    const salesEntries =
      Object.entries(
        salesByDay
      )
        .slice(0, 7)
        .reverse();


    const maximumSales =
      Math.max(
        ...salesEntries.map(
          ([, data]) =>
            data.sales
        ),
        1
      );


    if (
      salesEntries.length === 0
    ) {

      document.querySelector(
        "#sales-overview"
      ).innerHTML = `
        <div class="admin-empty-products">

          <div>◌</div>

          <h3>
            No sales data yet
          </h3>

          <p>
            Sales activity will appear here after customers place orders.
          </p>

        </div>
      `;

    } else {

      document.querySelector(
        "#sales-overview"
      ).innerHTML = `

        <div class="admin-sales-chart">

          ${salesEntries
            .map(
              ([date, data]) => {

                const height =
                  Math.max(
                    8,
                    Math.round(
                      (data.sales /
                        maximumSales) *
                        100
                    )
                  );

                return `

                  <div
                    class="admin-chart-column"
                  >

                    <div
                      class="admin-chart-value"
                    >
                      ${money(
                        data.sales
                      )}
                    </div>

                    <div
                      class="admin-chart-bar-wrap"
                    >

                      <div
                        class="admin-chart-bar"
                        style="height:${height}%"
                        title="${money(
                          data.sales
                        )}"
                      ></div>

                    </div>

                    <span>
                      ${escapeHtml(
                        date
                      )}
                    </span>

                    <small>
                      ${data.orders}
                      ${
                        data.orders ===
                        1
                          ? "order"
                          : "orders"
                      }
                    </small>

                  </div>

                `;

              }
            )
            .join("")}

        </div>

      `;

    }


    /* =======================================================
       BEST SELLING PRODUCTS
       ======================================================= */

    const productSales = {};

    orderItems.forEach(
      (item) => {

        const productId =
          item.product_id ||
          `name-${item.product_name}`;

        if (
          !productSales[
            productId
          ]
        ) {

          productSales[
            productId
          ] = {
            name:
              item.product_name,
            unit:
              item.unit,
            quantity: 0,
            revenue: 0,
          };

        }

        productSales[
          productId
        ].quantity +=
          Number(
            item.quantity || 0
          );

        productSales[
          productId
        ].revenue +=
          Number(
            item.subtotal || 0
          );

      }
    );


    const bestProducts =
      Object.values(
        productSales
      )
        .sort(
          (a, b) =>
            b.quantity -
            a.quantity
        )
        .slice(0, 5);


    const maximumQuantity =
      Math.max(
        ...bestProducts.map(
          (product) =>
            product.quantity
        ),
        1
      );


    if (
      bestProducts.length === 0
    ) {

      document.querySelector(
        "#best-products"
      ).innerHTML = `
        <div class="admin-empty-products">

          <div>◇</div>

          <h3>
            No product sales yet
          </h3>

          <p>
            Best-selling products will appear here after orders are placed.
          </p>

        </div>
      `;

    } else {

      document.querySelector(
        "#best-products"
      ).innerHTML = `

        <div class="admin-best-product-list">

          ${bestProducts
            .map(
              (
                product,
                index
              ) => {

                const percentage =
                  Math.max(
                    8,
                    Math.round(
                      (product.quantity /
                        maximumQuantity) *
                        100
                    )
                  );

                return `

                  <div
                    class="admin-best-product"
                  >

                    <div
                      class="admin-product-rank"
                    >
                      ${index + 1}
                    </div>

                    <div
                      class="admin-best-product-main"
                    >

                      <div
                        class="admin-best-product-title"
                      >

                        <strong>
                          ${escapeHtml(
                            product.name
                          )}
                        </strong>

                        <span>
                          ${escapeHtml(
                            product.unit
                          )}
                        </span>

                      </div>

                      <div
                        class="admin-product-sales-bar"
                      >

                        <div
                          class="admin-product-sales-fill"
                          style="width:${percentage}%"
                        ></div>

                      </div>

                    </div>

                    <div
                      class="admin-best-product-number"
                    >

                      <strong>
                        ${product.quantity}
                      </strong>

                      <small>
                        sold
                      </small>

                    </div>

                    <div
                      class="admin-best-product-revenue"
                    >
                      ${money(
                        product.revenue
                      )}
                    </div>

                  </div>

                `;

              }
            )
            .join("")}

        </div>

      `;

    }


    /* =======================================================
       RECENT ORDERS
       ======================================================= */

    const recentOrders =
      orders.slice(0, 6);


    if (
      recentOrders.length === 0
    ) {

      document.querySelector(
        "#dashboard-recent-orders"
      ).innerHTML = `
        <div class="admin-empty-products">

          <div>▤</div>

          <h3>
            No orders yet
          </h3>

          <p>
            New customer orders will appear here.
          </p>

        </div>
      `;

    } else {

      document.querySelector(
        "#dashboard-recent-orders"
      ).innerHTML = `

        <div class="admin-recent-order-list">

          ${recentOrders
            .map(
              (order) => `

                <div
                  class="admin-recent-order"
                >

                  <div
                    class="admin-recent-order-id"
                  >
                    <strong>
                      #${order.id}
                    </strong>

                    <small>
                      ${formatDate(
                        order.created_at
                      )}
                    </small>
                  </div>


                  <div
                    class="admin-recent-order-customer"
                  >

                    <strong>
                      ${escapeHtml(
                        order.customer_name
                      )}
                    </strong>

                    <small>
                      ${escapeHtml(
                        order.customer_phone
                      )}
                    </small>

                  </div>


                  <div
                    class="admin-recent-order-type"
                  >
                    ${
                      order.fulfillment_type ===
                      "delivery"
                        ? "🚚 Delivery"
                        : "🛍 Pickup"
                    }
                  </div>


                  <div
                    class="admin-recent-order-total"
                  >
                    ${money(
                      order.total_amount
                    )}
                  </div>


                  <div>

                    <span
                      class="${statusClass(
                        order.status
                      )}"
                    >
                      ${escapeHtml(
                        statusText(
                          order.status
                        )
                      )}
                    </span>

                  </div>

                </div>

              `
            )
            .join("")}

        </div>

      `;

    }


    /* =======================================================
       EVENTS
       ======================================================= */

    document
      .querySelector(
        "#dashboard-view-orders"
      )
      ?.addEventListener(
        "click",
        () => {

          document
            .querySelector(
              '[data-section="orders"]'
            )
            ?.click();

        }
      );

  }


  /* =========================================================
     REFRESH
     ========================================================= */

  const refreshButton =
    document.querySelector(
      "#dashboard-refresh"
    );


  refreshButton?.addEventListener(
    "click",
    async () => {

      refreshButton.disabled =
        true;

      refreshButton.textContent =
        "↻ Loading...";

      await loadDashboardData();

      refreshButton.disabled =
        false;

      refreshButton.textContent =
        "↻ Refresh";

      showGlobalAdminToast(
        "Dashboard refreshed successfully.",
        "success"
      );

    }
  );


  await loadDashboardData();
}

async function loadProductsSection() {
  const content =
    document.querySelector("#admin-content");

  let searchTerm = "";
  let selectedCategory = "all";
  let currentPage = 1;

  const PRODUCTS_PER_PAGE = 12;

  content.innerHTML = `
    <div class="admin-products-page">

      <div class="admin-section-card">

        <div class="admin-section-heading">

          <div>
            <span>CATALOGUE</span>

            <h3>
              Product Management
            </h3>
          </div>

          <button
            id="add-product-button"
            class="admin-primary-button"
          >
            + Add Product
          </button>

        </div>

        <div class="admin-product-tools">

          <div class="admin-search-box">
            <span>⌕</span>

            <input
              type="text"
              id="product-search"
              placeholder="Search products..."
            />
          </div>

          <select
            id="product-category-filter"
            class="admin-category-filter"
          >
            <option value="all">
              All Categories
            </option>
          </select>

        </div>

        <div
          id="product-message"
          class="admin-product-message"
        ></div>

        <div
          id="admin-products-table"
          class="admin-products-table"
        >
          <div class="admin-loading">
            Loading products...
          </div>
        </div>

        <div
          id="product-pagination"
          class="admin-pagination"
        ></div>

      </div>

    </div>
  `;

  const searchInput =
    document.querySelector("#product-search");

  const categoryFilter =
    document.querySelector(
      "#product-category-filter"
    );

  const table =
    document.querySelector(
      "#admin-products-table"
    );

  const pagination =
    document.querySelector(
      "#product-pagination"
    );

  const message =
    document.querySelector(
      "#product-message"
    );

  const addButton =
    document.querySelector(
      "#add-product-button"
    );

  /*
   * Load products
   */

  const {
    data: productData,
    error: productError,
  } = await supabase
    .from("products")
    .select(`
      id,
      name,
      unit,
      price,
      category_id,
      is_active,
      categories (
        id,
        name
      )
    `)
    .order("id");

  if (productError) {
    console.error(
      "Products loading error:",
      productError
    );

    table.innerHTML = `
      <div class="admin-error-box">
        Unable to load products.
      </div>
    `;

    return;
  }

  products = productData || [];

  /*
   * Load categories
   */

  const {
    data: categoryData,
    error: categoryError,
  } = await supabase
    .from("categories")
    .select("id, name")
    .order("display_order")
    .order("id");

  if (categoryError) {
    console.error(
      "Categories loading error:",
      categoryError
    );
  }

  const categories =
    categoryData || [];

  categories.forEach((category) => {
    categoryFilter.innerHTML += `
      <option value="${category.id}">
        ${escapeHtml(category.name)}
      </option>
    `;
  });

  /*
   * Render products
   */

  function renderProducts() {
    let filteredProducts =
      [...products];

    if (searchTerm) {
      filteredProducts =
        filteredProducts.filter(
          (product) =>
            product.name
              .toLowerCase()
              .includes(
                searchTerm.toLowerCase()
              )
        );
    }

    if (
      selectedCategory !==
      "all"
    ) {
      filteredProducts =
        filteredProducts.filter(
          (product) =>
            String(
              product.category_id
            ) ===
            String(
              selectedCategory
            )
        );
    }

    const totalPages =
      Math.max(
        1,
        Math.ceil(
          filteredProducts.length /
            PRODUCTS_PER_PAGE
        )
      );

    if (
      currentPage > totalPages
    ) {
      currentPage = totalPages;
    }

    const start =
      (currentPage - 1) *
      PRODUCTS_PER_PAGE;

    const pageProducts =
      filteredProducts.slice(
        start,
        start +
          PRODUCTS_PER_PAGE
      );

    if (
      pageProducts.length ===
      0
    ) {
      table.innerHTML = `
        <div class="admin-empty-products">

          <div>⌕</div>

          <h3>
            No products found
          </h3>

          <p>
            Try another search or category.
          </p>

        </div>
      `;

      pagination.innerHTML = "";

      return;
    }

    table.innerHTML = `
      <div class="admin-product-header">

        <div>
          Product
        </div>

        <div>
          Category
        </div>

        <div>
          Unit
        </div>

        <div>
          Price
        </div>

        <div>
          Status
        </div>

        <div>
          Action
        </div>

      </div>

      ${pageProducts
        .map(
          (product) => `
            <div
              class="admin-product-row"
              data-product-id="${product.id}"
            >

              <div
                class="admin-product-name"
              >
                <strong>
                  ${escapeHtml(
                    product.name
                  )}
                </strong>

                <small>
                  #${product.id}
                </small>
              </div>

              <div>
                <span class="admin-product-category">
                  ${escapeHtml(
                    product.categories
                      ?.name ||
                      "Uncategorized"
                  )}
                </span>
              </div>

              <div>
                ${escapeHtml(
                  product.unit
                )}
              </div>

              <div>
                ${
                  product.price ===
                  null
                    ? `<span class="admin-no-price">
                        Price on request
                      </span>`
                    : `
                      <span class="admin-product-price">
                        ₹${Number(
                          product.price
                        ).toFixed(2)}
                      </span>
                    `
                }
              </div>

              <div>

                <button
                  class="
                    admin-status-toggle
                    ${
                      product.is_active
                        ? "active"
                        : "inactive"
                    }
                  "
                  data-toggle-id="${product.id}"
                >
                  ${
                    product.is_active
                      ? "Active"
                      : "Inactive"
                  }
                </button>

              </div>

              <div>

                <button
                  class="admin-edit-button"
                  data-edit-id="${product.id}"
                >
                  Edit
                </button>

              </div>

            </div>
          `
        )
        .join("")}
    `;

    pagination.innerHTML = `
      <button
        class="admin-page-button"
        id="product-prev"
        ${currentPage === 1 ? "disabled" : ""}
      >
        ←
      </button>

      <span>
        Page ${currentPage}
        of ${totalPages}
      </span>

      <button
        class="admin-page-button"
        id="product-next"
        ${
          currentPage === totalPages
            ? "disabled"
            : ""
        }
      >
        →
      </button>
    `;

    /*
     * Edit buttons
     */

    document
      .querySelectorAll(
        "[data-edit-id]"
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
                    button.dataset
                      .editId
                  )
              );

            if (product) {
              showEditProductModal(
                product,
                categories,
                renderProducts
              );
            }
          }
        );
      });

    /*
     * Active / inactive buttons
     */

    document
      .querySelectorAll(
        "[data-toggle-id]"
      )
      .forEach((button) => {
        button.addEventListener(
          "click",
          async () => {
            const id =
              Number(
                button.dataset
                  .toggleId
              );

            const product =
              products.find(
                (item) =>
                  item.id === id
              );

            if (!product) {
              return;
            }

            button.disabled = true;

            const {
              error,
            } = await supabase
              .from("products")
              .update({
                is_active:
                  !product.is_active,
                updated_at:
                  new Date().toISOString(),
              })
              .eq("id", id);

            if (error) {
              console.error(
                "Status update error:",
                error
              );

              showProductMessage(
                "Could not update product status.",
                "error"
              );

              button.disabled =
                false;

              return;
            }

            product.is_active =
              !product.is_active;

            renderProducts();

            showProductMessage(
              product.is_active
                ? "Product activated successfully."
                : "Product deactivated successfully.",
              "success"
            );
          }
        );
      });

    /*
     * Pagination
     */

    document
      .querySelector(
        "#product-prev"
      )
      ?.addEventListener(
        "click",
        () => {
          if (currentPage > 1) {
            currentPage--;
            renderProducts();
          }
        }
      );

    document
      .querySelector(
        "#product-next"
      )
      ?.addEventListener(
        "click",
        () => {
          if (
            currentPage <
            totalPages
          ) {
            currentPage++;
            renderProducts();
          }
        }
      );
  }

  /*
   * Search
   */

  searchInput.addEventListener(
    "input",
    () => {
      searchTerm =
        searchInput.value.trim();

      currentPage = 1;

      renderProducts();
    }
  );

  /*
   * Category filter
   */

  categoryFilter.addEventListener(
    "change",
    () => {
      selectedCategory =
        categoryFilter.value;

      currentPage = 1;

      renderProducts();
    }
  );

  /*
   * Add product
   */

  addButton.addEventListener(
    "click",
    () => {
      showAddProductModal(
        categories,
        async () => {
          await loadProductsSection();
        }
      );
    }
  );

  renderProducts();

  /*
   * Message helper
   */

  function showProductMessage(
    text,
    type
  ) {
    message.textContent = text;

    message.className =
      `admin-product-message ${type}`;

    setTimeout(() => {
      message.textContent = "";
      message.className =
        "admin-product-message";
    }, 3000);
  }
}


/* =========================================================
   EDIT PRODUCT MODAL
   ========================================================= */

function showEditProductModal(
  product,
  categories,
  onSaved
) {
  const modal =
    document.createElement("div");

  modal.className =
    "admin-modal-overlay";

  modal.innerHTML = `
    <div class="admin-modal">

      <button
        class="admin-modal-close"
        id="close-edit-modal"
      >
        ×
      </button>

      <span class="admin-modal-label">
        EDIT PRODUCT
      </span>

      <h2>
        ${escapeHtml(product.name)}
      </h2>

      <form
        id="edit-product-form"
        class="admin-product-form"
      >

        <label>
          Product Name

          <input
            type="text"
            id="edit-product-name"
            value="${escapeAttribute(
              product.name
            )}"
            required
          />
        </label>

        <label>
          Unit

          <input
            type="text"
            id="edit-product-unit"
            value="${escapeAttribute(
              product.unit
            )}"
            required
          />
        </label>

        <label>
          Price

          <input
            type="number"
            id="edit-product-price"
            value="${
              product.price ===
              null
                ? ""
                : product.price
            }"
            min="0"
            step="0.01"
            placeholder="Leave empty for Price on request"
          />

          <small>
            Leave empty if the price is not available.
          </small>
        </label>

        <label>
          Category

          <select
            id="edit-product-category"
            required
          >

            ${categories
              .map(
                (category) => `
                  <option
                    value="${category.id}"
                    ${
                      Number(
                        product.category_id
                      ) ===
                      Number(
                        category.id
                      )
                        ? "selected"
                        : ""
                    }
                  >
                    ${escapeHtml(
                      category.name
                    )}
                  </option>
                `
              )
              .join("")}

          </select>
        </label>

        <label
          class="admin-checkbox-label"
        >
          <input
            type="checkbox"
            id="edit-product-active"
            ${
              product.is_active
                ? "checked"
                : ""
            }
          />

          <span>
            Product is active
          </span>
        </label>

        <button
          type="submit"
          class="admin-primary-button admin-save-button"
        >
          Save Changes
        </button>

        <p
          id="edit-product-error"
          class="admin-modal-error"
        ></p>

      </form>

    </div>
  `;

  document.body.appendChild(
    modal
  );

  const form =
    modal.querySelector(
      "#edit-product-form"
    );

  const closeButton =
    modal.querySelector(
      "#close-edit-modal"
    );

  const errorMessage =
    modal.querySelector(
      "#edit-product-error"
    );

  closeButton.addEventListener(
    "click",
    () => modal.remove()
  );

  modal.addEventListener(
    "click",
    (event) => {
      if (
        event.target === modal
      ) {
        modal.remove();
      }
    }
  );

  form.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();

      const saveButton =
        form.querySelector(
          ".admin-save-button"
        );

      saveButton.disabled = true;
      saveButton.textContent =
        "Saving...";

      errorMessage.textContent =
        "";

      const name =
        modal.querySelector(
          "#edit-product-name"
        ).value.trim();

      const unit =
        modal.querySelector(
          "#edit-product-unit"
        ).value.trim();

      const priceInput =
        modal.querySelector(
          "#edit-product-price"
        ).value.trim();

      const categoryId =
        modal.querySelector(
          "#edit-product-category"
        ).value;

      const isActive =
        modal.querySelector(
          "#edit-product-active"
        ).checked;

      const price =
        priceInput === ""
          ? null
          : Number(priceInput);

      if (
        price !== null &&
        (!Number.isFinite(price) ||
          price < 0)
      ) {
        errorMessage.textContent =
          "Please enter a valid price.";

        saveButton.disabled =
          false;

        saveButton.textContent =
          "Save Changes";

        return;
      }

      const {
        error,
      } = await supabase
        .from("products")
        .update({
          name,
          unit,
          price,
          category_id:
            Number(categoryId),
          is_active: isActive,
          updated_at:
            new Date().toISOString(),
        })
        .eq("id", product.id);

      if (error) {
        console.error(
          "Product update error:",
          error
        );

        errorMessage.textContent =
          "Could not save changes.";

        saveButton.disabled =
          false;

        saveButton.textContent =
          "Save Changes";

        return;
      }

      modal.remove();

      await onSaved();

      showGlobalAdminToast(
        "Product updated successfully."
      );
    }
  );
}


/* =========================================================
   ADD PRODUCT MODAL
   ========================================================= */

function showAddProductModal(
  categories,
  onSaved
) {
  const modal =
    document.createElement("div");

  modal.className =
    "admin-modal-overlay";

  modal.innerHTML = `
    <div class="admin-modal">

      <button
        class="admin-modal-close"
        id="close-add-modal"
      >
        ×
      </button>

      <span class="admin-modal-label">
        NEW PRODUCT
      </span>

      <h2>
        Add Product
      </h2>

      <form
        id="add-product-form"
        class="admin-product-form"
      >

        <label>
          Product Name

          <input
            type="text"
            id="add-product-name"
            placeholder="Example: Mega Flower Pot"
            required
          />
        </label>

        <label>
          Unit

          <input
            type="text"
            id="add-product-unit"
            placeholder="Example: 1 Box"
            required
          />
        </label>

        <label>
          Price

          <input
            type="number"
            id="add-product-price"
            min="0"
            step="0.01"
            placeholder="Leave empty for Price on request"
          />
        </label>

        <label>
          Category

          <select
            id="add-product-category"
            required
          >

            <option value="">
              Select category
            </option>

            ${categories
              .map(
                (category) => `
                  <option
                    value="${category.id}"
                  >
                    ${escapeHtml(
                      category.name
                    )}
                  </option>
                `
              )
              .join("")}

          </select>
        </label>

        <button
          type="submit"
          class="admin-primary-button admin-add-save-button"
        >
          Add Product
        </button>

        <p
          id="add-product-error"
          class="admin-modal-error"
        ></p>

      </form>

    </div>
  `;

  document.body.appendChild(
    modal
  );

  const form =
    modal.querySelector(
      "#add-product-form"
    );

  const closeButton =
    modal.querySelector(
      "#close-add-modal"
    );

  const errorMessage =
    modal.querySelector(
      "#add-product-error"
    );

  closeButton.addEventListener(
    "click",
    () => modal.remove()
  );

  modal.addEventListener(
    "click",
    (event) => {
      if (
        event.target === modal
      ) {
        modal.remove();
      }
    }
  );

  form.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();

      const saveButton =
        form.querySelector(
          ".admin-add-save-button"
        );

      saveButton.disabled = true;
      saveButton.textContent =
        "Adding...";

      errorMessage.textContent =
        "";

      const name =
        modal.querySelector(
          "#add-product-name"
        ).value.trim();

      const unit =
        modal.querySelector(
          "#add-product-unit"
        ).value.trim();

      const priceInput =
        modal.querySelector(
          "#add-product-price"
        ).value.trim();

      const categoryId =
        modal.querySelector(
          "#add-product-category"
        ).value;

      const price =
        priceInput === ""
          ? null
          : Number(priceInput);

      if (
        price !== null &&
        (!Number.isFinite(price) ||
          price < 0)
      ) {
        errorMessage.textContent =
          "Please enter a valid price.";

        saveButton.disabled =
          false;

        saveButton.textContent =
          "Add Product";

        return;
      }

      if (!categoryId) {
        errorMessage.textContent =
          "Please select a category.";

        saveButton.disabled =
          false;

        saveButton.textContent =
          "Add Product";

        return;
      }

      const {
        error,
      } = await supabase
        .from("products")
        .insert({
          name,
          unit,
          price,
          category_id:
            Number(categoryId),
          is_active: true,
        });

      if (error) {
        console.error(
          "Product insert error:",
          error
        );

        errorMessage.textContent =
          "Could not add product.";

        saveButton.disabled =
          false;

        saveButton.textContent =
          "Add Product";

        return;
      }

      modal.remove();

      await onSaved();

      showGlobalAdminToast(
        "Product added successfully."
      );
    }
  );
}


/* =========================================================
   HELPERS
   ========================================================= */

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}

function showGlobalAdminToast(
  message
) {
  let toast =
    document.querySelector(
      "#admin-global-toast"
    );

  if (!toast) {
    toast =
      document.createElement(
        "div"
      );

    toast.id =
      "admin-global-toast";

    toast.className =
      "admin-global-toast";

    document.body.appendChild(
      toast
    );
  }

  toast.textContent =
    message;

  toast.classList.add(
    "show"
  );

  setTimeout(() => {
    toast.classList.remove(
      "show"
    );
  }, 3000);
}

async function loadCategoriesSection() {
  const content =
    document.querySelector("#admin-content");

  const {
    data,
    error,
  } = await supabase
    .from("categories")
    .select("id, name, display_order")
    .order("display_order")
    .order("id");

  if (error) {
    console.error(error);

    content.innerHTML = `
      <div class="admin-error-box">
        Unable to load categories.
      </div>
    `;

    return;
  }

  const categories = data || [];

  content.innerHTML = `
    <div class="admin-section-card">

      <div class="admin-section-heading">

        <div>
          <span>CATALOGUE</span>

          <h3>
            Categories
          </h3>
        </div>

        <span class="admin-count">
          ${categories.length} categories
        </span>

      </div>

      <div class="admin-category-list">

        ${categories
          .map(
            (category, index) => `
              <div class="admin-category-row">

                <div class="admin-category-number">
                  ${String(index + 1).padStart(
                    2,
                    "0"
                  )}
                </div>

                <div class="admin-category-info">

                  <strong>
                    ${category.name}
                  </strong>

                  <span>
                    Display order:
                    ${category.display_order}
                  </span>

                </div>

              </div>
            `
          )
          .join("")}

      </div>

    </div>
  `;
}

/* =========================================================
   ORDERS MANAGER
   ========================================================= */

async function loadOrdersSection() {
  const content =
    document.querySelector("#admin-content");

  let searchTerm = "";
  let selectedStatus = "all";
  let currentPage = 1;

  const ORDERS_PER_PAGE = 10;

  content.innerHTML = `
    <div class="admin-orders-page">

      <div class="admin-section-card">

        <div class="admin-section-heading">

          <div>
            <span>SALES</span>

            <h3>
              Customer Orders
            </h3>
          </div>

          <span
            id="orders-count"
            class="admin-count"
          >
            Loading...
          </span>

        </div>

        <div class="admin-orders-tools">

          <div class="admin-search-box">

            <span>⌕</span>

            <input
              type="text"
              id="order-search"
              placeholder="Search by order ID, customer or phone..."
            />

          </div>

          <select
            id="order-status-filter"
            class="admin-category-filter"
          >

            <option value="all">
              All Statuses
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="confirmed">
              Confirmed
            </option>

            <option value="preparing">
              Preparing
            </option>

            <option value="completed">
              Completed
            </option>

            <option value="cancelled">
              Cancelled
            </option>

          </select>

          <button
            id="refresh-orders"
            class="admin-refresh-button"
          >
            ↻ Refresh
          </button>

        </div>

        <div
          id="orders-message"
          class="admin-product-message"
        ></div>

        <div
          id="admin-orders-table"
          class="admin-orders-table"
        >
          <div class="admin-loading">
            Loading orders...
          </div>
        </div>

        <div
          id="orders-pagination"
          class="admin-pagination"
        ></div>

      </div>

    </div>
  `;

  const searchInput =
    document.querySelector(
      "#order-search"
    );

  const statusFilter =
    document.querySelector(
      "#order-status-filter"
    );

  const refreshButton =
    document.querySelector(
      "#refresh-orders"
    );

  const table =
    document.querySelector(
      "#admin-orders-table"
    );

  const pagination =
    document.querySelector(
      "#orders-pagination"
    );

  const countLabel =
    document.querySelector(
      "#orders-count"
    );

  const message =
    document.querySelector(
      "#orders-message"
    );

  let orders = [];

  /*
   * Load orders from Supabase
   */

  async function fetchOrders() {
    table.innerHTML = `
      <div class="admin-loading">
        Loading orders...
      </div>
    `;

    const {
      data,
      error,
    } = await supabase
      .from("orders")
      .select(`
        id,
        customer_name,
        customer_phone,
        fulfillment_type,
        address,
        notes,
        total_amount,
        status,
        created_at,
        updated_at
      `)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Orders loading error:",
        error
      );

      table.innerHTML = `
        <div class="admin-error-box">
          Unable to load orders.
        </div>
      `;

      countLabel.textContent =
        "Unable to load";

      return;
    }

    orders = data || [];

    countLabel.textContent =
      `${orders.length} ${
        orders.length === 1
          ? "order"
          : "orders"
      }`;

    currentPage = 1;

    renderOrders();
  }

  /*
   * Render orders
   */

  function renderOrders() {
    let filteredOrders =
      [...orders];

    /*
     * Search
     */

    if (searchTerm) {
      const search =
        searchTerm.toLowerCase();

      filteredOrders =
        filteredOrders.filter(
          (order) => {
            return (
              String(order.id)
                .toLowerCase()
                .includes(search) ||

              String(
                order.customer_name
              )
                .toLowerCase()
                .includes(search) ||

              String(
                order.customer_phone
              )
                .toLowerCase()
                .includes(search)
            );
          }
        );
    }

    /*
     * Status filter
     */

    if (
      selectedStatus !==
      "all"
    ) {
      filteredOrders =
        filteredOrders.filter(
          (order) =>
            order.status ===
            selectedStatus
        );
    }

    const totalPages =
      Math.max(
        1,
        Math.ceil(
          filteredOrders.length /
            ORDERS_PER_PAGE
        )
      );

    if (
      currentPage > totalPages
    ) {
      currentPage = totalPages;
    }

    const start =
      (currentPage - 1) *
      ORDERS_PER_PAGE;

    const pageOrders =
      filteredOrders.slice(
        start,
        start +
          ORDERS_PER_PAGE
      );

    /*
     * Empty state
     */

    if (
      pageOrders.length === 0
    ) {
      table.innerHTML = `
        <div class="admin-empty-products">

          <div>▤</div>

          <h3>
            No orders found
          </h3>

          <p>
            Try changing your search or status filter.
          </p>

        </div>
      `;

      pagination.innerHTML = "";

      return;
    }

    /*
     * Table header
     */

    table.innerHTML = `
      <div class="admin-order-header">

        <div>
          Order
        </div>

        <div>
          Customer
        </div>

        <div>
          Type
        </div>

        <div>
          Total
        </div>

        <div>
          Status
        </div>

        <div>
          Date
        </div>

        <div>
          Action
        </div>

      </div>

      ${pageOrders
        .map(
          (order) => `
            <div
              class="admin-order-row"
              data-order-id="${order.id}"
            >

              <div class="admin-order-id">

                <strong>
                  #${order.id}
                </strong>

                <small>
                  Order
                </small>

              </div>

              <div class="admin-order-customer">

                <strong>
                  ${escapeHtml(
                    order.customer_name
                  )}
                </strong>

                <small>
                  ${escapeHtml(
                    order.customer_phone
                  )}
                </small>

              </div>

              <div>

                <span class="admin-order-type">

                  ${
                    order.fulfillment_type ===
                    "delivery"
                      ? "Delivery"
                      : "Pickup"
                  }

                </span>

              </div>

              <div>

                <strong class="admin-order-total">
                  ₹${Number(
                    order.total_amount
                  ).toFixed(2)}
                </strong>

              </div>

              <div>

                <span
                  class="
                    admin-status
                    admin-status-${escapeAttribute(
                      order.status
                    )}
                  "
                >
                  ${escapeHtml(
                    formatOrderStatus(
                      order.status
                    )
                  )}
                </span>

              </div>

              <div class="admin-order-date">

                ${formatOrderDate(
                  order.created_at
                )}

              </div>

              <div>

                <button
                  class="admin-edit-button admin-view-order-button"
                  data-view-order="${order.id}"
                >
                  View
                </button>

              </div>

            </div>
          `
        )
        .join("")}
    `;

    /*
     * Pagination
     */

    pagination.innerHTML = `
      <button
        class="admin-page-button"
        id="orders-prev"
        ${
          currentPage === 1
            ? "disabled"
            : ""
        }
      >
        ←
      </button>

      <span>
        Page ${currentPage}
        of ${totalPages}
      </span>

      <button
        class="admin-page-button"
        id="orders-next"
        ${
          currentPage === totalPages
            ? "disabled"
            : ""
        }
      >
        →
      </button>
    `;

    /*
     * View order buttons
     */

    document
      .querySelectorAll(
        "[data-view-order]"
      )
      .forEach((button) => {
        button.addEventListener(
          "click",
          () => {
            const orderId =
              Number(
                button.dataset
                  .viewOrder
              );

            const order =
              orders.find(
                (item) =>
                  item.id ===
                  orderId
              );

            if (order) {
              showOrderDetailsModal(
                order,
                async () => {
                  await fetchOrders();
                }
              );
            }
          }
        );
      });

    /*
     * Pagination buttons
     */

    document
      .querySelector(
        "#orders-prev"
      )
      ?.addEventListener(
        "click",
        () => {
          if (currentPage > 1) {
            currentPage--;
            renderOrders();
          }
        }
      );

    document
      .querySelector(
        "#orders-next"
      )
      ?.addEventListener(
        "click",
        () => {
          if (
            currentPage <
            totalPages
          ) {
            currentPage++;
            renderOrders();
          }
        }
      );
  }

  /*
   * Search listener
   */

  searchInput.addEventListener(
    "input",
    () => {
      searchTerm =
        searchInput.value.trim();

      currentPage = 1;

      renderOrders();
    }
  );

  /*
   * Status filter listener
   */

  statusFilter.addEventListener(
    "change",
    () => {
      selectedStatus =
        statusFilter.value;

      currentPage = 1;

      renderOrders();
    }
  );

  /*
   * Refresh
   */

  refreshButton.addEventListener(
    "click",
    async () => {
      refreshButton.disabled =
        true;

      refreshButton.textContent =
        "↻ Loading...";

      await fetchOrders();

      refreshButton.disabled =
        false;

      refreshButton.textContent =
        "↻ Refresh";

      showOrderMessage(
        "Orders refreshed successfully.",
        "success"
      );
    }
  );

  /*
   * Message helper
   */

  function showOrderMessage(
    text,
    type
  ) {
    message.textContent =
      text;

    message.className =
      `admin-product-message ${type}`;

    setTimeout(() => {
      message.textContent = "";

      message.className =
        "admin-product-message";
    }, 3000);
  }

  await fetchOrders();
}


/* =========================================================
   ORDER DETAILS MODAL
   ========================================================= */

async function showOrderDetailsModal(
  order,
  onUpdated
) {
  const modal =
    document.createElement("div");

  modal.className =
    "admin-modal-overlay";

  modal.innerHTML = `
    <div class="admin-modal admin-order-modal">

      <button
        class="admin-modal-close"
        id="close-order-modal"
      >
        ×
      </button>

      <span class="admin-modal-label">
        ORDER DETAILS
      </span>

      <h2>
        Order #${order.id}
      </h2>

      <div
        id="order-details-content"
        class="admin-order-details-content"
      >
        <div class="admin-loading">
          Loading order details...
        </div>
      </div>

    </div>
  `;

  document.body.appendChild(
    modal
  );

  const closeButton =
    modal.querySelector(
      "#close-order-modal"
    );

  const detailsContent =
    modal.querySelector(
      "#order-details-content"
    );

  closeButton.addEventListener(
    "click",
    () => modal.remove()
  );

  modal.addEventListener(
    "click",
    (event) => {
      if (
        event.target === modal
      ) {
        modal.remove();
      }
    }
  );

  /*
   * Load order items
   */

  const {
    data: items,
    error,
  } = await supabase
    .from("order_items")
    .select(`
      id,
      product_id,
      product_name,
      unit,
      price,
      quantity,
      subtotal
    `)
    .eq(
      "order_id",
      order.id
    )
    .order("id");

  if (error) {
    console.error(
      "Order items loading error:",
      error
    );

    detailsContent.innerHTML = `
      <div class="admin-error-box">
        Unable to load order items.
      </div>
    `;

    return;
  }

  const orderItems =
    items || [];

  detailsContent.innerHTML = `
    <div class="admin-order-info-grid">

      <div class="admin-order-info-card">

        <span>
          CUSTOMER
        </span>

        <strong>
          ${escapeHtml(
            order.customer_name
          )}
        </strong>

        <small>
          ${escapeHtml(
            order.customer_phone
          )}
        </small>

      </div>

      <div class="admin-order-info-card">

        <span>
          ORDER TYPE
        </span>

        <strong>
          ${
            order.fulfillment_type ===
            "delivery"
              ? "Delivery"
              : "Pickup"
          }
        </strong>

        ${
          order.fulfillment_type ===
          "delivery" &&
          order.address
            ? `
              <small>
                ${escapeHtml(
                  order.address
                )}
              </small>
            `
            : `
              <small>
                Customer pickup
              </small>
            `
        }

      </div>

      <div class="admin-order-info-card">

        <span>
          ORDER DATE
        </span>

        <strong>
          ${formatOrderDate(
            order.created_at
          )}
        </strong>

      </div>

      <div class="admin-order-info-card">

        <span>
          TOTAL
        </span>

        <strong class="admin-order-detail-total">
          ₹${Number(
            order.total_amount
          ).toFixed(2)}
        </strong>

      </div>

    </div>

    <div class="admin-order-status-section">

      <div>
        <span class="admin-modal-label">
          ORDER STATUS
        </span>

        <p>
          Update the current order stage.
        </p>
      </div>

      <select
        id="order-status-select"
        class="admin-order-status-select"
      >

        <option
          value="pending"
          ${
            order.status ===
            "pending"
              ? "selected"
              : ""
          }
        >
          Pending
        </option>

        <option
          value="confirmed"
          ${
            order.status ===
            "confirmed"
              ? "selected"
              : ""
          }
        >
          Confirmed
        </option>

        <option
          value="preparing"
          ${
            order.status ===
            "preparing"
              ? "selected"
              : ""
          }
        >
          Preparing
        </option>

        <option
          value="completed"
          ${
            order.status ===
            "completed"
              ? "selected"
              : ""
          }
        >
          Completed
        </option>

        <option
          value="cancelled"
          ${
            order.status ===
            "cancelled"
              ? "selected"
              : ""
          }
        >
          Cancelled
        </option>

      </select>

      <button
        id="save-order-status"
        class="admin-primary-button"
      >
        Save Status
      </button>

    </div>

    <div class="admin-order-items-section">

      <div class="admin-order-items-heading">

        <div>
          <span class="admin-modal-label">
            ITEMS
          </span>

          <h3>
            ${orderItems.length}
            ${
              orderItems.length === 1
                ? "Product"
                : "Products"
            }
          </h3>
        </div>

      </div>

      <div class="admin-order-items-list">

        ${
          orderItems.length === 0
            ? `
              <div class="admin-placeholder">
                <p>
                  No order items found.
                </p>
              </div>
            `
            : orderItems
                .map(
                  (item, index) => `
                    <div class="admin-order-item">

                      <div class="admin-order-item-number">
                        ${String(
                          index + 1
                        ).padStart(
                          2,
                          "0"
                        )}
                      </div>

                      <div class="admin-order-item-main">

                        <strong>
                          ${escapeHtml(
                            item.product_name
                          )}
                        </strong>

                        <small>
                          ${escapeHtml(
                            item.unit
                          )}
                        </small>

                      </div>

                      <div class="admin-order-item-quantity">

                        <span>
                          Qty
                        </span>

                        <strong>
                          ${item.quantity}
                        </strong>

                      </div>

                      <div class="admin-order-item-price">

                        <small>
                          ₹${Number(
                            item.price
                          ).toFixed(2)}
                          each
                        </small>

                        <strong>
                          ₹${Number(
                            item.subtotal
                          ).toFixed(2)}
                        </strong>

                      </div>

                    </div>
                  `
                )
                .join("")
        }

      </div>

    </div>

    ${
      order.notes
        ? `
          <div class="admin-order-notes">

            <span>
              CUSTOMER NOTES
            </span>

            <p>
              ${escapeHtml(
                order.notes
              )}
            </p>

          </div>
        `
        : ""
    }

    <div
      id="order-status-message"
      class="admin-product-message"
    ></div>
  `;

  /*
   * Save status
   */

  const saveStatusButton =
    modal.querySelector(
      "#save-order-status"
    );

  const statusSelect =
    modal.querySelector(
      "#order-status-select"
    );

  const statusMessage =
    modal.querySelector(
      "#order-status-message"
    );

  saveStatusButton.addEventListener(
    "click",
    async () => {
      const newStatus =
        statusSelect.value;

      saveStatusButton.disabled =
        true;

      saveStatusButton.textContent =
        "Saving...";

      statusMessage.textContent =
        "";

      const {
        error: updateError,
      } = await supabase
        .from("orders")
        .update({
          status: newStatus,
          updated_at:
            new Date().toISOString(),
        })
        .eq(
          "id",
          order.id
        );

      if (updateError) {
        console.error(
          "Order status update error:",
          updateError
        );

        statusMessage.textContent =
          "Could not update order status.";

        statusMessage.className =
          "admin-product-message error";

        saveStatusButton.disabled =
          false;

        saveStatusButton.textContent =
          "Save Status";

        return;
      }

      order.status =
        newStatus;

      statusMessage.textContent =
        "Order status updated successfully.";

      statusMessage.className =
        "admin-product-message success";

      saveStatusButton.disabled =
        false;

      saveStatusButton.textContent =
        "Save Status";

      await onUpdated();
    }
  );
}


/* =========================================================
   ORDER HELPERS
   ========================================================= */

function formatOrderStatus(
  status
) {
  const labels = {
    pending: "Pending",
    confirmed: "Confirmed",
    preparing: "Preparing",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return (
    labels[status] ||
    status
  );
}

function formatOrderDate(
  dateString
) {
  if (!dateString) {
    return "—";
  }

  const date =
    new Date(dateString);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—";
  }

  return date.toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}


checkAdminSession();