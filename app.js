const form = document.getElementById("comment-form");
const commentList = document.getElementById("comment-list");
const sectionFilter = document.getElementById("filter-section");
const sentimentFilter = document.getElementById("filter-sentiment");
const searchInput = document.getElementById("search-input");
const resetButton = document.getElementById("reset-storage");

const totalCount = document.getElementById("total-count");
const positiveCount = document.getElementById("positive-count");
const neutralCount = document.getElementById("neutral-count");
const negativeCount = document.getElementById("negative-count");

const storageKey = "tt27-comments";

const defaultComments = [
  {
    id: crypto.randomUUID(),
    author: "Trần Minh Tâm",
    organization: "THCS Thành Công",
    section: "Điều 5 - Tiêu chí đánh giá",
    sentiment: "positive",
    message:
      "Tiêu chí được trình bày rõ, giúp giáo viên theo dõi tiến độ học sinh thuận lợi hơn. Đề nghị bổ sung thêm ví dụ minh hoạ.",
    createdAt: new Date().toISOString(),
  },
  {
    id: crypto.randomUUID(),
    author: "Lê Thuỳ Linh",
    organization: "Phòng GD&ĐT Quận 3",
    section: "Điều 7 - Quy trình thực hiện",
    sentiment: "neutral",
    message:
      "Quy trình hiện tại phù hợp, tuy nhiên cần hướng dẫn cụ thể hơn về biểu mẫu để tránh nhầm lẫn giữa các đơn vị.",
    createdAt: new Date().toISOString(),
  },
  {
    id: crypto.randomUUID(),
    author: "Nguyễn Hải Nam",
    organization: "THPT Lê Quý Đôn",
    section: "Điều 9 - Hồ sơ lưu trữ",
    sentiment: "negative",
    message:
      "Yêu cầu lưu trữ hồ sơ quá nhiều bước, có thể gây áp lực cho giáo viên chủ nhiệm. Mong xem xét tinh gọn.",
    createdAt: new Date().toISOString(),
  },
];

const loadComments = () => {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    localStorage.setItem(storageKey, JSON.stringify(defaultComments));
    return [...defaultComments];
  }
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Không thể đọc dữ liệu nhận xét", error);
    return [];
  }
};

const saveComments = (comments) => {
  localStorage.setItem(storageKey, JSON.stringify(comments));
};

let comments = loadComments();

const formatDate = (iso) =>
  new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const updateStats = () => {
  totalCount.textContent = comments.length;
  positiveCount.textContent = comments.filter((c) => c.sentiment === "positive").length;
  neutralCount.textContent = comments.filter((c) => c.sentiment === "neutral").length;
  negativeCount.textContent = comments.filter((c) => c.sentiment === "negative").length;
};

const updateSectionFilter = () => {
  const sections = [...new Set(comments.map((comment) => comment.section))].sort();
  const current = sectionFilter.value;
  sectionFilter.innerHTML = '<option value="all">Tất cả mục/điều</option>';
  sections.forEach((section) => {
    const option = document.createElement("option");
    option.value = section;
    option.textContent = section;
    sectionFilter.appendChild(option);
  });
  if (sections.includes(current)) {
    sectionFilter.value = current;
  }
};

const buildCard = (comment) => {
  const card = document.createElement("article");
  card.className = "comment-card";

  const header = document.createElement("header");
  const name = document.createElement("strong");
  name.textContent = comment.author;
  const badge = document.createElement("span");
  badge.className = `badge ${comment.sentiment}`;
  badge.textContent =
    comment.sentiment === "positive"
      ? "Tích cực"
      : comment.sentiment === "neutral"
      ? "Trung lập"
      : "Quan ngại";

  header.appendChild(name);
  header.appendChild(badge);

  const meta = document.createElement("div");
  meta.className = "comment-meta";
  meta.innerHTML = `<span>${comment.organization}</span><span>•</span><span>${comment.section}</span><span>•</span><span>${formatDate(
    comment.createdAt
  )}</span>`;

  const message = document.createElement("p");
  message.textContent = comment.message;

  card.appendChild(header);
  card.appendChild(meta);
  card.appendChild(message);

  return card;
};

const renderComments = () => {
  const search = searchInput.value.toLowerCase();
  const section = sectionFilter.value;
  const sentiment = sentimentFilter.value;

  const filtered = comments.filter((comment) => {
    const matchesSearch =
      !search ||
      [comment.author, comment.organization, comment.section, comment.message]
        .join(" ")
        .toLowerCase()
        .includes(search);
    const matchesSection = section === "all" || comment.section === section;
    const matchesSentiment = sentiment === "all" || comment.sentiment === sentiment;
    return matchesSearch && matchesSection && matchesSentiment;
  });

  commentList.innerHTML = "";

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Chưa có nhận xét phù hợp với bộ lọc hiện tại.";
    commentList.appendChild(empty);
    return;
  }

  filtered
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach((comment) => commentList.appendChild(buildCard(comment)));
};

const syncUI = () => {
  updateStats();
  updateSectionFilter();
  renderComments();
};

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const newComment = {
    id: crypto.randomUUID(),
    author: formData.get("author").trim(),
    organization: formData.get("organization").trim(),
    section: formData.get("section").trim(),
    sentiment: formData.get("sentiment"),
    message: formData.get("message").trim(),
    createdAt: new Date().toISOString(),
  };

  comments = [newComment, ...comments];
  saveComments(comments);
  form.reset();
  syncUI();
});

[sectionFilter, sentimentFilter, searchInput].forEach((el) => {
  el.addEventListener("input", renderComments);
});

resetButton.addEventListener("click", () => {
  if (!comments.length) {
    return;
  }
  const confirmed = window.confirm("Bạn có chắc muốn xoá toàn bộ nhận xét?");
  if (!confirmed) {
    return;
  }
  comments = [];
  saveComments(comments);
  syncUI();
});

syncUI();
