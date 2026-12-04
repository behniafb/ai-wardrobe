"""City weather and forecast integration using isolated synthetic responses only."""
import json
from datetime import date, timedelta
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
from browser_support import app_origin, launch_browser, block_external_requests, open_app


def forecast():
    days = [(date.today() + timedelta(days=n)).isoformat() for n in range(14)]
    return {'timezone': 'Etc/UTC', 'current': {'time': days[0] + 'T12:00', 'temperature_2m': 8, 'apparent_temperature': 5, 'weather_code': 3, 'wind_speed_10m': 12},
            'daily': {'time': days, 'temperature_2m_min': [3] * 14, 'temperature_2m_max': [13] * 14, 'apparent_temperature_min': [1] * 14, 'apparent_temperature_max': [11] * 14, 'precipitation_probability_max': [70] * 14, 'weather_code': [63] * 14, 'wind_speed_10m_max': [20] * 14}}


with app_origin() as origin, sync_playwright() as p:
    browser = launch_browser(p)
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    block_external_requests(context)
    requests, failures = [], {'offline': False}

    def search_response(route):
        requests.append(route.request)
        route.fulfill(json={'results': [
            {'id': 1, 'name': 'Example city', 'country': 'First country', 'latitude': 35.7, 'longitude': 51.4, 'timezone': 'Etc/UTC'},
            {'id': 2, 'name': 'Example city', 'country': 'Second country', 'latitude': 20, 'longitude': 30, 'timezone': 'Etc/UTC'}]})

    def forecast_response(route):
        requests.append(route.request)
        if failures['offline']:
            route.abort()
        else:
            route.fulfill(json=forecast())

    context.route('https://geocoding-api.open-meteo.com/**', search_response)
    context.route('https://api.open-meteo.com/**', forecast_response)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    open_app(page, origin)
    page.get_by_role('button', name='Explore with sample wardrobe').click()
    page.wait_for_function('() => state.onboarded && !interactionPending')
    page.evaluate("async () => {state.profile.temperature='22';await save();navigate('weather');}")
    assert len(requests) == 0
    # A portable city is data, not consent for automatic network requests.
    page.evaluate("""async () => {const data=C.exportData(state);data.weather={location:{id:'3',name:'Imported city',country:'Third country',admin1:'',latitude:40,longitude:10,timezone:'Etc/UTC'}};state=C.applyImport(state,C.validateImport(data,state));await save();await WardrobeWeather.ensureFresh();await WardrobeWeather.ensureFresh(true);render();}""")
    assert len(requests) == 0
    page.reload()
    page.wait_for_function('() => state.onboarded')
    page.evaluate("navigate('weather')")
    assert len(requests) == 0
    page.get_by_role('button', name='Enable weather for this city', exact=True).click()
    page.wait_for_function('() => !interactionPending && state.weather?.enabled && state.weather?.cache?.days.length === 14')
    assert len(requests) == 1
    page.get_by_role('button', name='Remove weather city', exact=True).click()
    page.wait_for_function('() => !interactionPending')
    search_before = len(requests)
    page.get_by_label('City and country').fill('Example city')
    page.get_by_role('button', name='Search cities', exact=True).click()
    page.wait_for_function('() => !interactionPending')
    assert len(requests) == search_before + 1, 'Search must not automatically choose/send a forecast location'
    page.get_by_role('button', name='Example city, Second country', exact=True).click()
    page.wait_for_function('() => !interactionPending && state.weather?.cache?.days.length === 14')
    assert page.evaluate('state.weather.location.id') == '2'
    params = parse_qs(urlparse(requests[-1].url).query)
    assert params['latitude'] == ['20'] and params['longitude'] == ['30']
    assert params['forecast_days'] == ['14']
    assert page.locator('#app .list .tile').count() == 14
    assert page.evaluate("WardrobeWeather.context(state.weather.cache.days[7].date).temperatureC") == 8
    assert page.evaluate('state.profile.temperature') == '22'
    page.evaluate("async () => {state.profile.units='F';await save();render();}")
    assert '46°F' in page.locator('#app').inner_text()
    assert page.evaluate("WardrobeWeather.context(state.weather.cache.days[7].date,'F').temperatureC") == 8
    # Fresh cache does not make another request; failed refresh preserves data.
    before = len(requests)
    page.evaluate('WardrobeWeather.ensureFresh()')
    assert len(requests) == before
    failures['offline'] = True
    page.get_by_role('button', name='Refresh weather', exact=True).click()
    page.wait_for_function('() => !interactionPending && !!state.weather.lastError')
    assert page.evaluate('state.weather.cache.days.length') == 14
    assert 'Cached' in page.locator('#app').inner_text()
    assert page.evaluate('state.profile.temperature') == '22'
    exported = page.evaluate('C.exportData(state).weather')
    assert list(exported) == ['location'], exported
    assert all('authorization' not in request.headers for request in requests)
    page.reload()
    page.wait_for_function('() => state.onboarded')
    assert page.evaluate('state.weather.location.id') == '2'
    assert page.evaluate('state.weather.cache.days.length') == 14
    page.evaluate("navigate('weather')")
    page.get_by_role('button', name='Remove weather city', exact=True).click()
    page.wait_for_function('() => !interactionPending')
    assert page.evaluate('state.weather.location') is None
    assert page.evaluate('state.weather.cache') is None
    assert not errors, errors
    print('PASS: explicit city selection; 14-day forecast; units/date context; cache/offline/restart; private exports; fixed endpoints')
    browser.close()
