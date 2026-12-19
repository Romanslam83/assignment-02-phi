const API_URL = "https://www.thecocktaildb.com/api/json/v1/1";

const drinkContainer = document.getElementById("drinkContainer");
const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("searchInput");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const modalBody = document.getElementById("modalBody");

const cart = [];

const detailsModal = new bootstrap.Modal(
    document.getElementById("detailsModal")
);

async function loadDefaultDrinks() {
    try {
        const response = await fetch(`${API_URL}/search.php?f=a`);
        if(!response.ok){
            throw new Error("API Error");
        }
        const data = await response.json();
        const drinks = (data.drinks || []).slice(0,10);
        displayDrinks(drinks);
    } catch (error){
        showMessage("Failed to load drinks!");
        console.log(error);
    }
}
document.addEventListener("DOMContentLoaded", loadDefaultDrinks);
searchForm.addEventListener("submit", function(event){
    event.preventDefault();
    searchDrinks();
});

async function searchDrinks() {
    const searchValue = searchInput.value.trim();
    if(!searchValue){
        loadDefaultDrinks();
        return;
    }
    drinkContainer.innerHTML=`
        <div class ="col-12 text-center">
            <div class="spinner-border text-primary"></div>
            <p>Searching...</p>
        </div>
    `;
    try {
        let url;
        if(searchValue.length === 1){
            url = `${API_URL}/search.php?f=${encodeURIComponent(searchValue)}`;
        } else {
            url = `${API_URL}/search.php?s=${encodeURIComponent(searchValue)}`;
        }
        const response = await fetch(url);
        if(!response.ok){
            throw new Error("Search Failed");
        }
        const data = await response.json();
        if(!data.drinks){
            showMessage("No drinks found!");
            return;
        }
        displayDrinks(data.drinks);
    } catch(error){
        showMessage("Search failed!");
        console.log(error)
    }
}

function displayDrinks(drinks){
    drinkContainer.innerHTML = "";
    if(!drinks || drinks.length === 0){
        showMessage("No drinks found!");
        return;
    }
    drinks.forEach(drink => {
        const div = document.createElement("div");
        div.className = "col-lg-4 col-md-6 col-sm-12";
        const isSelected = cart.some(item => item.idDrink === drink.idDrink);
        const instructions = drink.strInstructions || "No instructions available.";
        const shortInstructions = instructions.length > 15 ? instructions.slice(0,15) + "..." : instructions;
        div.innerHTML = `
            <div class="card drink-card">
                <img src="${escapeHTML(drink.strDrinkThumb)}" alt="${escapeHTML(drink.strDrink)}">
                <div class="card-body">
                    <h5 class="card-title">
                        Name: ${escapeHTML(drink.strDrink)}
                    </h5>
                    <p class="category">
                        Category: ${escapeHTML(drink.strCategory || "N/A")}
                    </p>
                    <p class="instructions">
                        Instructions: ${escapeHTML(shortInstructions)}
                    </p>
                    <div class="card-buttons">
                        <button class="btn ${isSelected ? 'btn-success' : 'btn-outline-primary'}"
                        onclick="addToCart('${drink.idDrink}')" 
                        ${isSelected ? 'disabled' : ''}
                        >
                        ${isSelected ? 'Already Selected' : 'Add to Cart'}
                        </button>
                        <button  class="btn btn-outline-primary"
                        onclick="showDetails('${drink.idDrink}')"
                        >
                            Details
                        </button>
                    </div>
                </div>
            </div>
        `;
        drinkContainer.appendChild(div);
    });
}

async function addToCart(drinkId) {
    if(cart.length >= 7){
        alert("You cannot add more than 7 drinks!");
        return;
    }
    if(cart.some(item => item.idDrink === drinkId)) {
        alert("This drink is already in cart!");
        return;
    }

    try{
        const response = await fetch(`${API_URL}/lookup.php?i=${encodeURIComponent(drinkId)}`);
        if(!response.ok){
            throw new Error("Drink not found!");
        }
        const data = await response.json();
        const drink = data.drinks && data.drinks[0];

        if(!drink){
            alert("Drink not found!");
            return;
        }
        cart.push(drink);
        displayCart();
        displayDrinksButton(drinkId);
    } catch(error){
        alert("Failed to add drink!");
        console.log(error);
    }
}

function displayDrinksButton(drinkId){
    const buttons = document.querySelectorAll(".card-buttons button");
    buttons.forEach(button => {
        const onclickValue = button.getAttribute("onclick");
        if(onclickValue === `addToCart('${drinkId}')`){
            button.innerText = "Already Selected";
            button.disabled = true;
            button.classList.remove("btn-outline-primary");
            button.classList.add("btn-success");
        }
    });
}

function displayCart() {
    cartCount.innerHTML = cart.length;
    cartItems.innerHTML = "";
    if(cart.length === 0){
        cartItems.innerHTML = `
            <tr>
                <td colspan="3" class="text-center">
                No items added yet.
                </td>
            </tr>
        `;
        return;
    }
    cart.forEach((drink,index) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td>
                <img src="${escapeHTML(drink.strDrinkThumb)}" alt="${escapeHTML(drink.strDrinkThumb)}">
            </td>
            <td>${escapeHTML(drink.strDrink)}</td>
        `;
        cartItems.appendChild(tr);
    });
}

async function showDetails(drinkId) {
    modalBody.innerHTML = `
        <div class="text-center py-4">
            <div class="spinner-border text-primary"></div>
            <p>Loading Details...</p>
        </div>
    `;
    detailsModal.show();
    try {
        const response = await fetch(`${API_URL}/lookup.php?i=${encodeURIComponent(drinkId)}`);
        if(!response.ok){
            throw new Error("Details not found");
        }
        const data = await response.json();
        const drink = data.drinks && data.drinks[0];
        if(!drink){
            modalBody.innerHTML = "Drinks details not found.";
            return;
        }
        let Ingredients = "";
        for(let i = 1; i<= 15; i++){
            const ingredient = drink[`strIngredient${i}`];
            const measure = drink[`strMeasure${i}`];
            if(ingredient && ingredient.trim()){
                Ingredients += `
                    <li>
                    ${escapeHTML(measure || "")}
                    ${escapeHTML(ingredient)}
                    </li>
                `;
            }
        }
        modalBody.innerHTML = `
            <div class="row g-4">
                <div class="col-md-5">
                    <img src="${escapeHTML(drink.strDrinkThumb)}" class="modal-drink-img" alt="${escapeHTML(drink.strDrink)}">
                </div>
                <div class="col-md-7">
                    <h3 class="fw-bold">${escapeHTML(drink.strDrink)}</h3>
                    <p><strong>Category:</strong>${escapeHTML(drink.strCategory || "N/A")}</p>
                    <p><strong>Alcoholic:</strong>${escapeHTML(drink.strAlcoholic || "N/A")}</p>
                    <p><strong>Glass:</strong>${escapeHTML(drink.strGlass || "N/A")}</p>
                    <p><strong>Drink Id:</strong>${escapeHTML(drink.idDrink || "N/A")}</p>
                    <p><strong>Date Modified:</strong>${escapeHTML(drink.dateModified || "N/A")}</p>
                </div>
                
            </div>
        `;
    } catch(error){
        modalBody.innerHTML = `
        <p class="text-danger">
            Failed to load details!
        </p>
        `;
        console.log(error);
    }
}

function showMessage(message){
    drinkContainer.innerHTML=`
    <div class="col-12">
        <div class="alert alert-warning text-center">
            ${escapeHTML(message)}
        </div>
    </div>
    `;
}

function escapeHTML(value){
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&":"&amp;",
        "<":"&lt;",
        ">":"&gt;",
        '"':"&quot;",
        "'":"&#39;"
    })[char]);
}