/**
 * DigitalHavenStudioGl - Email Signup Controller & Integration Module
 * Handles email validation, success/error states, and Mailchimp / ConvertKit API integration placeholders.
 */

document.addEventListener('DOMContentLoaded', () => {
  initEmailSignupForms();
});

function initEmailSignupForms() {
  const forms = document.querySelectorAll('.newsletter-form');

  forms.forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const emailInput = form.querySelector('.newsletter-input');
      const submitBtn = form.querySelector('button[type="submit"]');

      if (!emailInput) return;

      const email = emailInput.value.trim();

      // Clear any existing inline message elements
      let messageContainer = form.querySelector('.newsletter-feedback');
      if (!messageContainer) {
        messageContainer = document.createElement('div');
        messageContainer.className = 'newsletter-feedback';
        messageContainer.style.fontSize = '0.85rem';
        messageContainer.style.marginTop = '8px';
        messageContainer.style.fontWeight = '600';
        form.appendChild(messageContainer);
      }

      // Basic Email Validation Regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        showFormError(messageContainer, '⚠️ Please enter a valid email address.');
        return;
      }

      // Show Loading State
      const originalBtnText = submitBtn ? submitBtn.innerText : 'Subscribe';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Subscribing...';
      }

      try {
        // Call the API Integration Placeholder Function below
        const response = await sendToEmailMarketingProvider(email, form);

        if (response.success) {
          showFormSuccess(messageContainer, `✨ Welcome! ${email} has been subscribed to our cozy crochet club.`);
          emailInput.value = '';
          if (typeof showToast === 'function') {
            showToast('💌 Subscribed! Check your inbox for your free pattern guide.');
          }
        } else {
          showFormError(messageContainer, response.message || 'An error occurred. Please try again.');
        }
      } catch (err) {
        showFormError(messageContainer, 'Unable to subscribe at this time. Please try again later.');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = originalBtnText;
        }
      }
    });
  });
}

/**
 * ==============================================================================
 * MAILCHIMP / CONVERTKIT / KLAVIYO INTEGRATION PLACEHOLDER
 * ==============================================================================
 * Replace or customize this function when connecting your live email marketing API.
 * 
 * Example ConvertKit API integration:
 *   const API_KEY = 'YOUR_CONVERTKIT_API_KEY';
 *   const FORM_ID = 'YOUR_FORM_ID';
 *   const response = await fetch(`https://api.convertkit.com/v3/forms/${FORM_ID}/subscribe`, {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({ api_key: API_KEY, email: email })
 *   });
 * 
 * Example Mailchimp Form action POST:
 *   Submit form directly to your Mailchimp audience JSONP URL.
 * ==============================================================================
 */
async function sendToEmailMarketingProvider(email, formElement) {
  // Simulate network request latency (500ms)
  await new Promise(resolve => setTimeout(resolve, 500));

  console.log(`[Email Signup API Placeholder] Recieved email for subscription: ${email}`);

  // Return success response (mock provider response)
  return {
    success: true,
    message: 'Subscriber successfully added to audience list!'
  };
}

/* Helper Functions for Form UI States */
function showFormSuccess(container, msg) {
  container.style.color = '#388E3C'; // Success Green
  container.style.display = 'block';
  container.textContent = msg;

  setTimeout(() => {
    container.style.display = 'none';
  }, 5000);
}

function showFormError(container, msg) {
  container.style.color = '#D32F2F'; // Error Red
  container.style.display = 'block';
  container.textContent = msg;
}
