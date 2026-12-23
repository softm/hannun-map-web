// Semantic icons, authored static paths only; caller supplies the accessible label.
const paths={
 menu:'M4 6h16M4 12h16M4 18h16',list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
 map:'m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15',
 search:'m21 21-5-5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 filter:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
 locate:'M12 2v4m0 12v4M2 12h4m12 0h4M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',layers:'m3 7 9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5',
 share:'M6 12l12-7M6 12l12 7M6 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm12-7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
 refresh:'M20 7v5h-5M4 17v-5h5M20 12a8 8 0 0 0-14-5M4 12a8 8 0 0 0 14 5',
 saved:'M6 3h12v18l-6-4-6 4V3Z',more:'M5 12h.01M12 12h.01M19 12h.01',
 close:'m6 6 12 12M18 6 6 18',fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 account:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9v-2a8 8 0 0 1 16 0v2',
 chevron:'m8 10 4 4 4-4'
}
export function mapIcon(doc,name){
 const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.9')
 svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round')
 const p=doc.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',paths[name]||paths.more);svg.append(p);return svg
}
