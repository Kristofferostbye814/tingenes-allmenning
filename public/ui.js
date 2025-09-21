function updateHeadline(newText) {
  const headline = document.querySelector('h1');
  if (headline) {
    headline.textContent = newText;
  }
}

module.exports = { updateHeadline };
