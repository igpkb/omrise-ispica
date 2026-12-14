'use strict';
document.querySelectorAll('[data-search-collection]').forEach(collection=>{
  const controls=collection.querySelector('[data-search-controls]');
  const field=controls.querySelector('input');
  const clear=controls.querySelector('button');
  const status=controls.querySelector('[role="status"]');
  const entries=[...collection.querySelectorAll('[data-search-entry]')];
  const normalize=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const index=entries.map(entry=>normalize(entry.textContent));
  const nl=document.documentElement.lang==='nl';
  function filter(){
    const words=normalize(field.value.trim()).split(/\s+/).filter(Boolean);
    let count=0;
    entries.forEach((entry,i)=>{
      entry.hidden=!words.every(word=>index[i].includes(word));
      if(!entry.hidden)count++;
    });
    status.textContent=count===0?(nl?'Geen resultaten. Probeer een andere zoekterm.':'No matches. Try another search term.'):(nl?`${count} van ${entries.length} resultaten`:`${count} of ${entries.length} entries`);
    clear.disabled=!field.value;
  }
  controls.hidden=false;
  field.addEventListener('input',filter);
  clear.addEventListener('click',()=>{field.value='';filter();field.focus()});
  filter();
});
