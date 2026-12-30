// Narrow SDK double. The services still load their own adapters, clustering and selection.
(() => {
  const listeners = new WeakMap()
  const Event = {
    addListener(target, name, callback) {
      if (!listeners.has(target)) listeners.set(target, {})
      const set = listeners.get(target)[name] ??= new Set()
      set.add(callback)
      return {remove: () => set.delete(callback)}
    },
    removeListener(handle) { handle?.remove() },
    trigger(target, name, ...args) { listeners.get(target)?.[name]?.forEach(fn => fn(...args)) }
  }
  class Point { constructor(x, y) { Object.assign(this, {x,y}) } }
  class Size { constructor(width, height) { Object.assign(this, {width,height}) } }
  class LatLng extends Point {
    constructor(lat,lng) { super(lng,lat) }
    lat() { return this.y }
    lng() { return this.x }
  }
  class LatLngBounds {
    extend() { return this }
    getSW() { return new LatLng(33,124) }
    getNE() { return new LatLng(39,132) }
    hasLatLng(p) { return p.y>=33 && p.y<=39 && p.x>=124 && p.x<=132 }
  }
  class FakeMap {
    constructor(host, options) {
      this.host=typeof host==='string' ? document.getElementById(host) : host
      Object.assign(this,options)
      requestAnimationFrame(() => {
        for(const name of ['init','tilesloaded','idle']) Event.trigger(this,name)
      })
    }
    setOptions(options) { Object.assign(this,options) }
    getSize() { return new Size(this.host.clientWidth,this.host.clientHeight) }
    setSize() {}
    getCenter() { return this.center }
    setCenter(p) { this.center=p }
    panTo(p) { this.setCenter(p) }
    getZoom() { return this.zoom }
    setZoom(v) { this.zoom=v }
    setMapTypeId(t) { this.type=t }
    getMapTypeId() { return this.type || 'normal' }
    getBounds() { return new LatLngBounds() }
    fitBounds() {}
    getProjection() {
      const {width,height}=this.getSize()
      return {fromCoordToOffset: p => new Point(width/2+(p.x-126.9779)*11000,height/2-(p.y-37.5663)*11000)}
    }
  }
  class Marker {
    constructor(o) {
      this.el=document.createElement('div')
      this.el.style.position='absolute'
      this.el.onclick=() => Event.trigger(this,'click')
      this.setOptions(o)
    }
    setOptions(o) {
      Object.assign(this,o)
      if(o.icon?.content) this.el.innerHTML=o.icon.content
      if('map' in o) this.setMap(o.map)
      if(this.position && this.map) this.setPosition(this.position)
    }
    setIcon(icon) { this.setOptions({icon}) }
    setZIndex(v) { this.el.style.zIndex=v }
    setPosition(p) {
      this.position=p
      if (!this.map) return
      const {x,y}=this.map.getProjection().fromCoordToOffset(p)
      this.el.style.left=x+'px'
      this.el.style.top=y+'px'
    }
    setMap(m) { this.map=m; if(m) m.host.append(this.el); else this.el.remove() }
    getMap() { return this.map }
  }
  window.naver={maps:{Map:FakeMap,Service:{geocode(){throw Error("unexpected geocode")},reverseGeocode(){throw Error("unexpected reverse geocode")}},Marker,Point,Size,LatLng,LatLngBounds,Event,
    MapTypeId:{NORMAL:'normal',HYBRID:'hybrid'},Position:{RIGHT_BOTTOM:0},ZoomControlStyle:{SMALL:0}}}
})()
