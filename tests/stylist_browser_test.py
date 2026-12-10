"""Real UI styling/Old-status regressions; every provider response is synthetic."""
import json
from playwright.sync_api import sync_playwright
from browser_support import app_origin, launch_browser, block_external_requests, open_app


with app_origin() as origin, sync_playwright() as p:
    browser = launch_browser(p)
    context = browser.new_context(viewport={"width": 390, "height": 844})
    block_external_requests(context)
    page = context.new_page()
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_app(page, origin)
    page.get_by_role("button", name="Explore with sample wardrobe").click()
    page.wait_for_function("() => state.onboarded && !interactionPending")
    page.evaluate("""async () => {
      state=C.empty();state.onboarded=true;
      state.items=[
        C.item({id:'old-top',name:'Old home shirt',category:'Shirts',status:'Old',color:'Red',images:[DEMO_IMAGES[0]]}),
        C.item({id:'ready-top',name:'Blue striped shirt',category:'Shirts',color:'Blue',secondaryColors:'White',material:'Cotton',pattern:'Stripes',formality:'Business casual',style:'Smart casual',notes:'SYNTHETIC_PRIVATE_GARMENT_NOTE',images:[DEMO_IMAGES[0]]}),
        C.item({id:'bottom',name:'Dark jeans',category:'Jeans',color:'Blue',images:[DEMO_IMAGES[1]]}),
        C.item({id:'shoes',name:'White shoes',category:'Shoes',color:'White',images:[DEMO_IMAGES[2]]}),
        C.item({id:'coat',name:'Rain coat',category:'Jackets & coats',material:'Waterproof',images:[DEMO_IMAGES[3]]})
      ];
      Object.assign(state.profile,{name:'SYNTHETIC_PRIVATE_PROFILE_NAME',styles:'Smart casual',colors:'Blue, White',avoid:'Red',formality:'Business casual',occasions:'Work',season:'Winter',units:'F',temperature:'77'});
      state.settings={provider:'groq',aiEnabled:true,groqFreeConfirmed:true};sessionKeys.groq='SYNTHETIC_TEST_KEY_ONLY';
      const date=new Date();date.setDate(date.getDate()+3);window.stylingFutureDate=C.dateKey(date);
      state.weather={enabled:true,location:{id:'test-city',name:'Test City',country:'Germany',admin1:'',latitude:52.52,longitude:13.41,timezone:'Europe/Berlin'},cache:{locationKey:'52.52,13.41',fetchedAt:Date.now(),timezone:'Europe/Berlin',current:null,days:[
        {date:C.dateKey(),temperatureMinC:24,temperatureMaxC:30,temperatureC:27,apparentTemperatureC:27,precipitationProbability:0,windSpeedKmh:5,condition:'Clear'},
        {date:stylingFutureDate,temperatureMinC:1,temperatureMaxC:7,temperatureC:4,apparentTemperatureC:2,precipitationProbability:80,windSpeedKmh:20,condition:'Rain'}
      ]}};
      window.stylingRequests=[];window.stylingMockMode='valid';const originalFetch=window.fetch;
      window.fetch=async (url,options)=>{
        if(!String(url).startsWith('https://api.groq.com/'))return originalFetch(url,options);
        const body=JSON.parse(options.body);stylingRequests.push({url,body});
        const chosen=JSON.parse(body.messages.at(-1).content).preferences.includeIds[0]||'ready-top';
        const outfit={name:'AI weather look',itemIds:[chosen,'bottom','shoes','coat'],reason:'Existing garments matched to selected date and rain.'};
        let content=JSON.stringify({outfits:[outfit]}),finish_reason='stop',refusal=null;
        if(stylingMockMode==='http429')return new Response('',{status:429,headers:{'Retry-After':'60'}});
        if(stylingMockMode==='http401')return new Response('',{status:401});
        if(stylingMockMode==='truncated'){content='{"outfits":[';finish_reason='length';}
        if(stylingMockMode==='refusal'){content=null;refusal='Synthetic refusal';}
        if(stylingMockMode==='malformed')content='This is not JSON';
        if(stylingMockMode==='null')content='null';
        if(stylingMockMode==='invented')content=JSON.stringify({outfits:[{...outfit,itemIds:['invented-id','bottom','shoes']}]});
        if(stylingMockMode==='old')content=JSON.stringify({outfits:[{...outfit,itemIds:['old-top','bottom','shoes']}]});
        return new Response(JSON.stringify({choices:[{finish_reason,message:{content,refusal}}]}),{status:200,headers:{'Content-Type':'application/json'}});
      };
      await save();setTab('today');
    }""")
    assert page.evaluate("!currentSuggestion().itemIds.includes('old-top')")

    # A user can deliberately build and wear Old garments without restoring suggestions.
    page.locator("#nav").get_by_role("button", name="Stylist").click()
    page.get_by_role("button", name="Build an outfit", exact=False).click()
    for slot, garment in [("Top", "Old home shirt"), ("Bottom", "Dark jeans"), ("Shoes", "White shoes")]:
        page.locator(f'[data-action="choose-slot"][data-value="{slot}"]').first.click()
        page.get_by_role("button", name=garment, exact=False).click()
    page.get_by_label("Outfit name", exact=True).fill("Manual Old outfit")
    page.get_by_role("button", name="Save outfit", exact=True).click()
    page.get_by_role("button", name="Wear this outfit", exact=True).click()
    assert page.locator('select[name="status_old-top"]').input_value() == "Old"
    page.get_by_role("button", name="Confirm wear", exact=True).click()
    page.wait_for_function("() => !interactionPending && state.wears.length === 1")
    assert page.evaluate("findItem('old-top').status") == "Old"
    assert page.evaluate("findItem('old-top').lastWorn === C.dateKey()")
    page.get_by_role("button", name="Done", exact=True).click()
    assert page.evaluate("!currentSuggestion().itemIds.includes('old-top')")

    # Planner generation must use the actual future date, profile and its forecast.
    page.evaluate("() => {setTab('planner');navigate('plan',{plan:{id:'future-plan',date:stylingFutureDate,occasion:'Outdoor meeting',notes:''}});}")
    page.get_by_role("button", name="Generate outfit", exact=True).click()
    assert page.get_by_label("Outfit date", exact=True).input_value() == page.evaluate("stylingFutureDate")
    assert page.get_by_label("Temperature override", exact=False).input_value() == "", "Weather must not become an implicit manual override"
    page.get_by_role("button", name="Generate with free AI", exact=True).click()
    page.wait_for_function("() => !interactionPending && page.name === 'results'")
    page.get_by_text("AI weather look", exact=True).wait_for()
    assert page.evaluate("generationSource") == "ai"
    assert "AI suggestions" in page.locator("#app").inner_text()
    request = page.evaluate("stylingRequests.at(-1).body")
    assert request["model"] == "openai/gpt-oss-20b"
    assert request["reasoning_effort"] == "low" and request["include_reasoning"] is False
    assert request["response_format"]["json_schema"]["strict"] is True
    sent = json.loads(request["messages"][-1]["content"])
    preferences = sent["preferences"]
    assert preferences["date"] == page.evaluate("stylingFutureDate")
    assert preferences["occasion"] == "Outdoor meeting"
    assert preferences["style"] == "Smart casual" and preferences["formality"] == "Business casual"
    assert preferences["favoriteColors"] == ["Blue", "White"] and preferences["avoidColors"] == ["Red"]
    assert preferences["temperature"] == 2 and preferences["temperatureUnit"] == "C"
    assert preferences["temperatureSource"] == "weather" and preferences["weather"]["condition"] == "Rain"
    garment = next(item for item in sent["wardrobe"] if item["id"] == "ready-top")
    assert garment["secondaryColors"] == "White" and garment["material"] == "Cotton" and garment["pattern"] == "Stripes"
    assert not any(item["id"] == "old-top" for item in sent["wardrobe"])
    serialized = json.dumps(request)
    for private in ["data:image", "SYNTHETIC_PRIVATE_GARMENT_NOTE", "SYNTHETIC_PRIVATE_PROFILE_NAME", "SYNTHETIC_TEST_KEY_ONLY", "latitude", "longitude"]:
        assert private not in serialized, private

    # Errors remain visible with an honest local-source label after the transient toast.
    for mode, expected in [("http429", "quota"), ("http401", "HTTP 401"), ("truncated", "cut short"), ("refusal", "could not complete"), ("malformed", "structured data"), ("null", "outfits"), ("invented", "no outfit suitable"), ("old", "no outfit suitable")]:
        page.get_by_role("button", name="Change preferences", exact=True).click()
        before = page.evaluate("stylingRequests.length")
        page.evaluate("mode => stylingMockMode=mode", mode)
        page.get_by_role("button", name="Generate with free AI", exact=True).click()
        page.wait_for_function("() => !interactionPending && page.name === 'results'")
        assert page.evaluate("stylingRequests.length") == before + 1, mode
        assert page.evaluate("generationSource") == "local", mode
        assert expected.lower() in page.evaluate("generationError").lower(), (mode, page.evaluate("generationError"))
        assert "Local suggestions" in page.locator("#app").inner_text(), mode
        assert page.locator("#app .note.error").is_visible(), mode
        assert page.evaluate("results.every(o => o.itemIds.every(id => C.eligible(findItem(id))))"), mode
        if mode == "http429":
            page.wait_for_timeout(3700)
            assert page.locator("#app .note.error").is_visible()

    # Missing key and missing eligible core slots fail locally, without an API call.
    for kind in ["key", "slots"]:
        page.get_by_role("button", name="Change preferences", exact=True).click()
        before = page.evaluate("stylingRequests.length")
        page.evaluate("kind => {stylingMockMode='valid';if(kind==='key')sessionKeys.groq='';else{sessionKeys.groq='SYNTHETIC_TEST_KEY_ONLY';findItem('ready-top').status='Old';}}", kind)
        page.get_by_role("button", name="Generate with free AI", exact=True).click()
        page.wait_for_function("() => !interactionPending && page.name === 'results'")
        assert page.evaluate("stylingRequests.length") == before, kind
        assert page.evaluate("generationSource") == "local"
        assert page.locator("#app .note.error").is_visible()
        assert ("API key" if kind == "key" else "top") in page.evaluate("generationError")

    assert not errors, errors
    print("PASS: Old manual build/wear and auto exclusion; strict AI request/profile/future weather; privacy; bounded failure paths and honest fallback")
    browser.close()
