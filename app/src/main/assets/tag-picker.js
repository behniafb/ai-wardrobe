/* Presets edit the same portable text fields that existing backups use. */
const tagPresets={
 season:['Spring','Summer','Autumn','Winter'],
 style:['Casual','Smart casual','Business casual','Formal','Sporty','Minimal','Streetwear','Classic'],
 occasion:['Everyday','Work','Meeting','Weekend','Travel','Sport','Party','Formal event'],
 color:['Black','White','Grey','Blue','Beige','Brown','Green','Red','Pink','Purple','Yellow','Orange'],
 material:['Cotton','Wool','Linen','Denim','Leather','Silk','Polyester','Nylon'],
 pattern:['Solid','Striped','Checked','Printed','Floral','Textured'],
 formality:['Casual','Smart casual','Business casual','Formal'],
};
const tagKey=value=>value.trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
function renderTagOptions(presets,selected){
 const values=new Map(selected.map(value=>[tagKey(value),value]));
 const options=new Map(presets.map(value=>[tagKey(value),value]));
 for(const [key,value] of values)options.set(key,value);
 return [...options].map(([key,value])=>`<button type="button" class="chip tag-chip ${values.has(key)?'active':''}" data-tag-option="${attr(value)}" aria-pressed="${values.has(key)}">${values.has(key)?icon('check',14):''}${txt(value)}</button>`).join('');
}
function tagPicker(label,name,family,value='',single=false){
 const presets=tagPresets[family];
 return `<fieldset class="tag-picker" data-tag-family="${family}" data-tag-single="${single}"><legend>${txt(label)}</legend>
  <input type="hidden" name="${attr(name)}" value="${attr(value)}" data-tag-field>
  <div class="tag-options">${renderTagOptions(presets,C.tags(value))}</div>
  <details class="custom-tag"><summary>+ Custom</summary><div class="row"><input type="text" data-tag-input maxlength="80" aria-label="Custom ${attr(label.toLowerCase())}">
  <button type="button" class="secondary" data-add-tag>Add</button></div></details></fieldset>`;
}
function updateTags(picker,button,custom){
 const hidden=picker.querySelector('[data-tag-field]'),input=picker.querySelector('[data-tag-input]');
 const selected=C.tags(hidden.value),value=custom?input.value.trim():button.dataset.tagOption;
 if(!value)return;
 if(custom&&C.tags(value).length!==1){toast('Add one tag at a time.');return;}
 const found=selected.findIndex(tag=>tagKey(tag)===tagKey(value));
 if(!custom&&found>=0)selected.splice(found,1);
 if(found<0){if(picker.dataset.tagSingle==='true')selected.length=0;selected.push(value);}
 const text=selected.join(', ');
 if(text.length>20000){toast('These tags are too long.');return;}
 hidden.value=text;
 const options=picker.querySelector('.tag-options');
 options.innerHTML=renderTagOptions(tagPresets[picker.dataset.tagFamily],selected);
 if(custom){input.value='';input.focus();}
 else [...options.children].find(el=>tagKey(el.dataset.tagOption)===tagKey(value))?.focus({preventScroll:true});
}
document.addEventListener('click',event=>{
 const control=event.target.closest('[data-tag-option],[data-add-tag]'),picker=control?.closest('[data-tag-family]');
 if(picker)updateTags(picker,control,control.hasAttribute('data-add-tag'));
});
document.addEventListener('keydown',event=>{
 const input=event.target;
 if(event.key==='Enter'&&input.matches('[data-tag-input]')){event.preventDefault();updateTags(input.closest('[data-tag-family]'),null,true);}
});
