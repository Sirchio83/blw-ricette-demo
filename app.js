async function loadData(){
  const [recipes, safeCuts] = await Promise.all([
    fetch('data/recipes.json').then(r=>r.json()),
    fetch('data/safe_cuts.json').then(r=>r.json())
  ]);
  return {recipes, safeCuts};
}

function populateIngredients(safeCuts){
  const sel = document.getElementById('ingredientSelect');
  const items = Object.keys(safeCuts).sort();
  sel.innerHTML = items.map(i=>`<option value="${i}">${i}</option>`).join('');
}

function safeCutFor(safeCuts, ingredient, age){
  const info = safeCuts[ingredient];
  if(!info) return null;
  // Trova la più vicina non superiore all'età selezionata
  const order = ["6m+","8m+","10m+","12m+"];
  const targetIdx = order.indexOf(age);
  let chosen = info.find(x=>order.indexOf(x.age)===targetIdx);
  if(!chosen){
    // fallback: il più vicino precedente
    for(let i=targetIdx;i>=0;i--){
      chosen = info.find(x=>order.indexOf(x.age)===i);
      if(chosen) break;
    }
  }
  return chosen;
}

function renderSafeCut(chosen){
  const box = document.getElementById('safeCutResult');
  if(!chosen){
    box.innerHTML = "<p>Seleziona alimento ed età per vedere tagli e consistenza.</p>";
    return;
  }
  box.innerHTML = `
    <h3>${chosen.title}</h3>
    <p class="meta">${chosen.subtitle||''}</p>
    <div class="badges">
      <span class="badge">Età: ${chosen.age}</span>
      <span class="badge">Consistenza: ${chosen.texture}</span>
    </div>
    <p><strong>Taglio sicuro:</strong> ${chosen.cut}</p>
    <p><strong>Note:</strong> ${chosen.notes||'—'}</p>
  `;
}

function matchesFilters(r, q, diet, texture){
  const text = (r.title + ' ' + r.subtitle + ' ' + r.ingredients.map(i=>i.item).join(' ') + ' ' + r.steps.join(' ')).toLowerCase();
  if(q && !text.includes(q.toLowerCase())) return false;
  if(diet && r.diet !== diet) return false;
  if(texture && r.safe_cut?.texture !== texture) return false;
  return true;
}

function recipeCard(r){
  const totalMins = (r.prep_minutes||0) + (r.cook_minutes||0);
  const allergens = (r.allergens && r.allergens.length) ? r.allergens.join(', ') : '—';
  const texture = r.safe_cut?.texture ? r.safe_cut.texture : '—';
  const cut = r.safe_cut?.description ? r.safe_cut.description : '—';
  const img = r.images?.cover_url || 'assets/cover-motif.svg';
  const diet = r.diet || '—';
  return `<article class="card" data-slug="${r.slug}">
    <div class="badges">
      <span class="badge">Età: ${r.age}</span>
      <span class="badge">Tempo: ${totalMins} min</span>
      <span class="badge">Dieta: ${diet}</span>
      <span class="badge">Consistenza: ${texture}</span>
    </div>
    <h3>${r.title}</h3>
    <p class="meta">${r.subtitle||''}</p>
    <p class="meta"><strong>Taglio sicuro:</strong> ${cut}</p>
    <p class="meta"><strong>Allergeni:</strong> ${allergens}</p>
    <details>
      <summary>Ingredienti</summary>
      <ul>${r.ingredients.map(i=>`<li>${i.qty||''} ${i.unit||''} ${i.item}${i.allergen?` <em>(${i.allergen})</em>`:''}</li>`).join('')}</ul>
    </details>
    <details>
      <summary>Passaggi</summary>
      <ol>${r.steps.map(s=>`<li>${s}</li>`).join('')}</ol>
    </details>
    ${r.tips && r.tips.length ? `<details><summary>Consigli</summary><ul>${r.tips.map(t=>`<li>${t}</li>`).join('')}</ul></details>`:''}
  </article>`;
}

function renderRecipes(recipes){
  const wrap = document.getElementById('results');
  const q = document.getElementById('q').value.trim();
  const diet = document.getElementById('diet').value;
  const texture = document.getElementById('texture').value;
  const filtered = recipes.filter(r => matchesFilters(r, q, diet, texture));
  wrap.innerHTML = filtered.map(recipeCard).join('');
}

(async function init(){
  const {recipes, safeCuts} = await loadData();

  // Link al libro (modifica questa variabile in app.js oppure via data-attribute)
  const bookURL = "https://www.amazon.it"; // TODO: incolla qui il link del tuo libro
  document.getElementById('bookLink').href = bookURL;

  // Safe cuts
  populateIngredients(safeCuts);
  const ingredientSelect = document.getElementById('ingredientSelect');
  const ageSelect = document.getElementById('ageSelect');
  const updateSafe = ()=>{
    const chosen = safeCutFor(safeCuts, ingredientSelect.value, ageSelect.value);
    renderSafeCut(chosen);
  };
  ingredientSelect.addEventListener('change', updateSafe);
  ageSelect.addEventListener('change', updateSafe);
  updateSafe();

  // Ricette
  ['q','diet','texture'].forEach(id=>{
    document.getElementById(id).addEventListener('input', ()=>renderRecipes(recipes));
    document.getElementById(id).addEventListener('change', ()=>renderRecipes(recipes));
  });
  renderRecipes(recipes);
})();