import { db } from './firebase-module.js';
import { addDoc, collection, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";

class PricingCalculator {
    // ... (Existing PricingCalculator class is unchanged) ...
    static RISK_PROFILES = { 'LAV': 0.35, 'MEDIUM': 0.40, 'HØY': 0.50 };
    static INVENTORY_ADJUSTMENT = [
        { threshold: 10, adjustment: 0.15 },
        { threshold: 5, adjustment: 0.10 },
        { threshold: 2, adjustment: 0.05 },
    ];
    static MINIMUM_PREMIUM = 0.25;
    static COVERAGE_RATIO_K = 0.60;
    static RENTAL_PERIOD = 12;
    static MINIMUM_BUYOUT_PRICE = 149;
    static CONTINUED_RENT_PERCENTAGE = 0.30;
    static MINIMUM_CONTINUED_RENT = 39;

    constructor(market_value, risk_profile, inventory_count) {
        this.M = parseFloat(market_value);
        this.risk_profile = risk_profile.toUpperCase();
        this.inventory_count = parseInt(inventory_count, 10);

        if (isNaN(this.M) || this.M <= 0 || isNaN(this.inventory_count) || this.inventory_count < 0) {
            throw new Error("Ugyldige input-verdier.");
        }

        this.P_base = PricingCalculator.RISK_PROFILES[this.risk_profile];
        this.I_adj = this._get_inventory_adjustment();
        this.P_adj = this._calculate_adjusted_premium();
        this.TCO_target = this.M * (1 + this.P_adj);
        
        const prices = this._calculate_prices();
        this.monthly_rent = prices.monthly_rent;
        this.buyout_price = prices.buyout_price;
        this.continued_rent = prices.continued_rent;
        this.total_cost_after_buyout = (this.monthly_rent * PricingCalculator.RENTAL_PERIOD) + this.buyout_price;
    }

    _get_inventory_adjustment() {
        for (const item of PricingCalculator.INVENTORY_ADJUSTMENT) {
            if (this.inventory_count >= item.threshold) return item.adjustment;
        }
        return 0.0;
    }

    _calculate_adjusted_premium() {
        return Math.max(PricingCalculator.MINIMUM_PREMIUM, this.P_base - this.I_adj);
    }

    _round_price(price, type) {
        if (price <= 0) return 0;
        if (type === 'rent') return Math.ceil(price / 10) * 10 - 1;
        if (type === 'buyout') {
            const base = Math.ceil(price / 50) * 50;
            return base - 1 > price && base - 1 > 0 ? base - 1 : base + 49;
        }
        return Math.ceil(price);
    }

    _calculate_prices() {
        const raw_monthly_rent = (this.TCO_target * PricingCalculator.COVERAGE_RATIO_K) / PricingCalculator.RENTAL_PERIOD;
        const rounded_monthly_rent = this._round_price(raw_monthly_rent, 'rent');
        const total_rent = rounded_monthly_rent * PricingCalculator.RENTAL_PERIOD;
        const raw_buyout_price = this.TCO_target - total_rent;
        const final_buyout_price = Math.max(PricingCalculator.MINIMUM_BUYOUT_PRICE, this._round_price(raw_buyout_price, 'buyout'));
        
        const raw_continued_rent = rounded_monthly_rent * PricingCalculator.CONTINUED_RENT_PERCENTAGE;
        const final_continued_rent = Math.max(this._round_price(raw_continued_rent, 'rent'), PricingCalculator.MINIMUM_CONTINUED_RENT);

        return {
            monthly_rent: rounded_monthly_rent,
            buyout_price: final_buyout_price,
            continued_rent: final_continued_rent,
        };
    }

    getPrices() {
        return {
            monthly_rent: this.monthly_rent,
            buyout_price: this.buyout_price,
            continued_rent: this.continued_rent,
            total_cost_after_buyout: this.total_cost_after_buyout,
        };
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('create-dpp-form');
    const auth = getAuth();

    // --- NYTT: Logikk for Tilstandsrapport ---
    const deviationInput = document.getElementById('deviation-input');
    const addDeviationButton = document.getElementById('add-deviation-button');
    const deviationsList = document.getElementById('deviations-list');
    let conditionDeviations = [];

    function renderDeviations() {
        deviationsList.innerHTML = '';
        conditionDeviations.forEach((deviation, index) => {
            const li = document.createElement('li');
            li.className = 'flex justify-between items-center bg-gray-900/50 p-2 rounded';
            li.innerHTML = `
                <span class="text-gray-300">${deviation}</span>
                <button type="button" data-index="${index}" class="remove-deviation-button text-red-500 hover:text-red-400 font-bold text-sm">Fjern</button>
            `;
            deviationsList.appendChild(li);
        });
    }

    addDeviationButton.addEventListener('click', () => {
        const deviationText = deviationInput.value.trim();
        if (deviationText) {
            conditionDeviations.push(deviationText);
            deviationInput.value = '';
            renderDeviations();
        }
    });

    deviationsList.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-deviation-button')) {
            const index = parseInt(e.target.dataset.index, 10);
            conditionDeviations.splice(index, 1);
            renderDeviations();
        }
    });
    // --- SLUTT: Logikk for Tilstandsrapport ---

    const pricingInputs = [
        document.getElementById('market_value'),
        document.getElementById('risk_profile'),
        document.getElementById('inventory_count'),
    ];
    
    const resultMonthlyRentEl = document.getElementById('result-monthly-rent');
    const resultBuyoutPriceEl = document.getElementById('result-buyout-price');
    const resultTotalCostEl = document.getElementById('result-total-cost');
    const continuedRentPriceEl = document.getElementById('continued-rent-price');

    let currentCalculatedPrices = null;

    function calculateAndDisplay() {
        // ... (Existing calculation logic is unchanged) ...
        const [marketValue, riskProfile, inventoryCount] = pricingInputs.map(el => el.value);

        if (marketValue && inventoryCount) {
            try {
                const calculator = new PricingCalculator(marketValue, riskProfile, inventoryCount);
                currentCalculatedPrices = calculator.getPrices();
                
                resultMonthlyRentEl.textContent = currentCalculatedPrices.monthly_rent;
                resultBuyoutPriceEl.textContent = currentCalculatedPrices.buyout_price;
                resultTotalCostEl.textContent = currentCalculatedPrices.total_cost_after_buyout;
                continuedRentPriceEl.textContent = currentCalculatedPrices.continued_rent;
            } catch (error) {
                resultMonthlyRentEl.textContent = '-';
                resultBuyoutPriceEl.textContent = '-';
                resultTotalCostEl.textContent = '-';
                continuedRentPriceEl.textContent = '-';
                currentCalculatedPrices = null;
            }
        } else {
             resultMonthlyRentEl.textContent = '-';
             resultBuyoutPriceEl.textContent = '-';
             resultTotalCostEl.textContent = '-';
             continuedRentPriceEl.textContent = '-';
             currentCalculatedPrices = null;
        }
    }

    pricingInputs.forEach(input => input.addEventListener('input', calculateAndDisplay));
    calculateAndDisplay();

    onAuthStateChanged(auth, user => {
        if (!user) {
            form.style.opacity = '0.5';
            form.style.pointerEvents = 'none';
            document.getElementById('feedback-message').textContent = "Du må være logget inn for å registrere produkter.";
            document.getElementById('feedback-message').style.color = "orange";
            return;
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!currentCalculatedPrices) {
                alert("Prisberegningen er ufullstendig. Fyll ut alle prisingsfelter.");
                return;
            }
            
            const submitButton = document.getElementById('submit-button');
            const submitText = document.getElementById('submit-text');
            const submitSpinner = document.getElementById('submit-spinner');
            const feedbackMessage = document.getElementById('feedback-message');

            submitText.classList.add('hidden');
            submitSpinner.classList.remove('hidden');
            submitButton.disabled = true;
            feedbackMessage.textContent = '';

            const newProductData = {
                identification: {
                    product_name: document.getElementById('product-name').value,
                    product_category: document.getElementById('product-category').value,
                },
                manufacturer: document.getElementById('manufacturer').value,
                sustainability: {
                    carbon_footprint: parseFloat(document.getElementById('carbon-footprint').value) || null,
                },
                circularity: {
                    repair_score: parseFloat(document.getElementById('repair-score').value) || null,
                    // NYTT: Legger til avvikslisten
                    condition_deviations: conditionDeviations 
                },
                pricing: {
                    market_value: parseFloat(document.getElementById('market_value').value),
                    risk_profile: document.getElementById('risk_profile').value,
                    inventory_count: parseInt(document.getElementById('inventory_count').value, 10),
                    monthly_rent: currentCalculatedPrices.monthly_rent,
                    buyout_price: currentCalculatedPrices.buyout_price,
                    continued_rent: currentCalculatedPrices.continued_rent,
                    total_cost_after_buyout: currentCalculatedPrices.total_cost_after_buyout
                },
                status: 'AVAILABLE',
                ownerId: user.uid,
                addedDate: serverTimestamp()
            };

            try {
                const docRef = await addDoc(collection(db, 'products_dpp'), newProductData);
                feedbackMessage.textContent = `Produkt opprettet med ID: ${docRef.id}! Går tilbake til kommandosenter...`;
                feedbackMessage.style.color = "lightgreen";
                setTimeout(() => { window.location.href = 'styringsverktoy.html'; }, 2000);
            } catch (error) {
                console.error("Feil ved oppretting av produkt: ", error);
                feedbackMessage.textContent = `Feil: ${error.message}. Sjekk konsollen.`;
                feedbackMessage.style.color = "red";
                submitText.classList.remove('hidden');
                submitSpinner.classList.add('hidden');
                submitButton.disabled = false;
            }
        });
    });
});
