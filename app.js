document.addEventListener('DOMContentLoaded', () => {
  // --- Mobile Menu Toggle ---
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  function toggleMenu() {
    menuToggle.classList.toggle('open');
    mobileMenu.classList.toggle('open');
    
    // Toggle scroll on body
    if (mobileMenu.classList.contains('open')) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', toggleMenu);
    
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // --- Interactive Budget Pacer Calculator ---
  const allowanceSlider = document.getElementById('allowance-slider');
  const allowanceValueDisplay = document.getElementById('allowance-value');
  const safeSpendDisplay = document.getElementById('safe-spend-value');
  const adviceTextDisplay = document.getElementById('result-advice-text');
  
  // App Mockup dynamic target
  const mockSafeVal = document.getElementById('mock-safe-val');

  const checkboxes = [
    { el: document.getElementById('bill-gym'), label: document.getElementById('label-gym') },
    { el: document.getElementById('bill-mobile'), label: document.getElementById('label-mobile') },
    { el: document.getElementById('bill-stream'), label: document.getElementById('label-stream') },
    { el: document.getElementById('bill-metro'), label: document.getElementById('label-metro') }
  ];

  function calculateDailyBudget() {
    if (!allowanceSlider) return;

    const allowance = parseInt(allowanceSlider.value, 10);
    
    // Format allowance with comma
    allowanceValueDisplay.textContent = `₹${allowance.toLocaleString('en-IN')}`;

    // Sum up active bills
    let totalBills = 0;
    checkboxes.forEach(item => {
      if (item.el && item.el.checked) {
        totalBills += parseInt(item.el.value, 10);
        item.label.classList.add('checked');
      } else if (item.label) {
        item.label.classList.remove('checked');
      }
    });

    // Pacing calculations assuming 30 days
    const remainingDays = 30;
    const netAllowance = allowance - totalBills;
    const dailyLimit = Math.max(0, Math.round(netAllowance / remainingDays));

    // Update main calculator display
    safeSpendDisplay.textContent = `₹${dailyLimit}`;
    
    // Sync with app mockup
    if (mockSafeVal) {
      mockSafeVal.textContent = `₹${dailyLimit}`;
    }

    // Dynamic advice text
    let advice = "";
    if (netAllowance < 0) {
      advice = "Warning: Fixed bills exceed your allowance! Time to cut subscriptions. ⚠️";
    } else if (dailyLimit >= 350) {
      advice = "You are living large! Room for a café burger and a premium cold brew. 🍔☕";
    } else if (dailyLimit >= 250) {
      advice = "Nice! Double cheese pizza, movie tickets, or auto rides are secure. 🍕🛺";
    } else if (dailyLimit >= 120) {
      advice = "Samosa and a hot cutting chai budget is secured. Good pacing! ☕";
    } else if (dailyLimit >= 60) {
      advice = "Stick to the college canteen meals. Limit the extra snacking! 🍛";
    } else if (dailyLimit > 0) {
      advice = "Strictly Maggi, college wifi, and tap water mode! Time to save. 🍜";
    } else {
      advice = "Uh oh, ₹0 daily limit. Tap water and positive thoughts only! 🥺";
    }

    adviceTextDisplay.textContent = advice;
  }

  // Bind event listeners
  if (allowanceSlider) {
    allowanceSlider.addEventListener('input', calculateDailyBudget);
  }

  checkboxes.forEach(item => {
    if (item.el) {
      item.el.addEventListener('change', calculateDailyBudget);
    }
  });

  // Run initial calculation on load
  calculateDailyBudget();

  // --- Smooth scroll offset for header ---
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        const headerOffset = 90; // Adjust as needed
        const elementPosition = targetElement.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });

  // --- Tilt Hover Effect for 3D Showcase (Desktop Only) ---
  const mockups = document.querySelectorAll('.mockup-card');
  
  if (window.innerWidth > 768) {
    mockups.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left; // x position within element
        const y = e.clientY - rect.top;  // y position within element
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        // Calculate rotation degrees (-10 to 10 deg)
        const rotateX = ((centerY - y) / centerY) * 12;
        const rotateY = ((x - centerX) / centerX) * 12;
        
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.04, 1.04, 1.04)`;
      });
      
      card.addEventListener('mouseleave', () => {
        // Reset to original styling defined in CSS based on class
        card.style.transform = '';
      });
    });
  }

  // --- FAQ Accordion Toggles ---
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const button = item.querySelector('.faq-question-btn');
    if (button) {
      button.addEventListener('click', () => {
        // Close all other active items
        faqItems.forEach(otherItem => {
          if (otherItem !== item && otherItem.classList.contains('active')) {
            otherItem.classList.remove('active');
          }
        });
        // Toggle current item
        item.classList.toggle('active');
      });
    }
  });

  // --- Contact Form Submission Simulation ---
  const contactForm = document.getElementById('bahi-contact-form');
  const contactContainer = document.getElementById('contact-form-wrapper');

  if (contactForm && contactContainer) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const nameInput = document.getElementById('student-name');
      const studentName = nameInput ? nameInput.value : 'friend';
      
      contactContainer.innerHTML = `
        <div class="form-success-alert">
          <div style="font-size: 4rem;">🎉</div>
          <h3>Message Sent!</h3>
          <p>Thanks for reaching out, <strong>${studentName}</strong>! Our student support team will get back to you within 24 hours. Keep pacing!</p>
          <a href="index.html" class="clay-button btn-teal">Go back Home</a>
        </div>
      `;
    });
  }
});
