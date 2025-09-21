const { updateHeadline } = require('./ui');

describe('updateHeadline', () => {
  beforeEach(() => {
    // Set up a basic HTML structure for each test
    document.body.innerHTML = '<h1>Initial Headline</h1>';
  });

  test('should update the h1 text content', () => {
    updateHeadline('New Headline');
    const headline = document.querySelector('h1');
    expect(headline.textContent).toBe('New Headline');
  });

  test('should not throw an error if h1 does not exist', () => {
    document.body.innerHTML = ''; // Remove the h1
    expect(() => updateHeadline('No headline to update')).not.toThrow();
  });
});
