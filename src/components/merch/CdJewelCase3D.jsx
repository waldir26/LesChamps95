import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Disc3, FolderOpen, RotateCcw } from 'lucide-react'

function createFallbackTexture(label, bg = '#1c1917', fg = '#f5f5f4') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 512)
    grad.addColorStop(0, bg)
    grad.addColorStop(1, '#0c0a09')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)

    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 8
    ctx.strokeRect(22, 22, 468, 468)

    ctx.fillStyle = fg
    ctx.font = '700 30px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, 256, 256)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createDiscFallbackTexture(title = 'CD') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = 256
    const cy = 256
    const grad = ctx.createConicGradient(0.5, cx, cy)
    grad.addColorStop(0, '#d4d4d8')
    grad.addColorStop(0.25, '#a1a1aa')
    grad.addColorStop(0.5, '#e4e4e7')
    grad.addColorStop(0.75, '#71717a')
    grad.addColorStop(1, '#d4d4d8')

    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, 252, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = 'rgba(15,15,17,0.8)'
    ctx.beginPath()
    ctx.arc(cx, cy, 122, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fafafa'
    ctx.font = '700 22px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(title || 'CD').slice(0, 22), cx, cy - 66)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createDiscDataBackTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const cx = 256
    const cy = 256

    const conic = ctx.createConicGradient(0.2, cx, cy)
    conic.addColorStop(0.0, '#cfe9e4')
    conic.addColorStop(0.18, '#e8dff5')
    conic.addColorStop(0.36, '#d9ece7')
    conic.addColorStop(0.55, '#f6e7d8')
    conic.addColorStop(0.76, '#cfdbe8')
    conic.addColorStop(1.0, '#cfe9e4')

    ctx.fillStyle = conic
    ctx.beginPath()
    ctx.arc(cx, cy, 256, 0, Math.PI * 2)
    ctx.fill()

    // Surcos concéntricos suaves de superficie óptica
    for (let r = 98; r < 248; r += 6) {
      ctx.strokeStyle =
        r % 12 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(90,105,115,0.08)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.stroke()
    }

    // Aro central clásico de CD
    ctx.fillStyle = '#e5e7eb'
    ctx.beginPath()
    ctx.arc(cx, cy, 108, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#3f3f46'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(cx, cy, 105, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#18181b'
    ctx.beginPath()
    ctx.arc(cx, cy, 56, 0, Math.PI * 2)
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function loadImageTexture(url, fallbackLabel, fallbackUrl) {
  const targetUrl = url || fallbackUrl
  if (!targetUrl) return createFallbackTexture(fallbackLabel)

  const loader = new THREE.TextureLoader()
  loader.setCrossOrigin('anonymous')
  const tex = loader.load(targetUrl)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createStudioEnvTexture(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color('#1d1c22')

  const panelGeo = new THREE.PlaneGeometry(8, 4)
  const softBoxMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  const softBox = new THREE.Mesh(panelGeo, softBoxMat)
  softBox.position.set(2.5, 5, 4.5)
  softBox.lookAt(0, 0, 0)
  envScene.add(softBox)

  const rt = pmrem.fromScene(envScene, 0.04)
  panelGeo.dispose()
  softBoxMat.dispose()
  pmrem.dispose()
  return rt
}

function createDiscFaceGeometry(outerR, innerR) {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true)
  shape.holes.push(hole)

  const geo = new THREE.ShapeGeometry(shape, 72)
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uv.setXY(i, x / (outerR * 2) + 0.5, y / (outerR * 2) + 0.5)
  }
  uv.needsUpdate = true
  return geo
}

export function CdJewelCase3D({
  coverUrl,
  backUrl,
  discUrl,
  trayUrl,
  title = 'CD',
}) {
  const containerRef = useRef(null)
  const lidOpenRef = useRef(false)
  const discOutRef = useRef(false)
  const resetCameraRef = useRef(null)

  const [isOpen, setIsOpen] = useState(false)
  const [discOut, setDiscOut] = useState(false)

  useEffect(() => {
    lidOpenRef.current = isOpen
  }, [isOpen])

  useEffect(() => {
    discOutRef.current = discOut
  }, [discOut])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const width = container.clientWidth || 360
    const height = container.clientHeight || 340

    const scene = new THREE.Scene()

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100)
    camera.position.set(0, 0.18, 5.15)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setClearColor(0x000000, 0)
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap

    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const envRT = createStudioEnvTexture(renderer)
    scene.environment = envRT
    scene.environmentIntensity = 0.55

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.minDistance = 3.1
    controls.maxDistance = 8

    const ambient = new THREE.AmbientLight(0xf8fafc, 1.1)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xfff8eb, 2.0)
    keyLight.position.set(2.8, 4.6, 5.2)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.width = 1024
    keyLight.shadow.mapSize.height = 1024
    keyLight.shadow.bias = -0.0005
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(0xcbd5e1, 0.65)
    rimLight.position.set(-4, 1.5, -3)
    scene.add(rimLight)

    const caseWidth = 2.48
    const caseHeight = 2.26
    const railThick = 0.045
    const spineWidth = 0.24
    const trayDepth = 0.15
    const lidDepth = 0.05

    const floorGeo = new THREE.PlaneGeometry(14, 14)
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.36 })
    const floorMesh = new THREE.Mesh(floorGeo, floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.position.y = -caseHeight / 2 - 0.08
    floorMesh.receiveShadow = true
    scene.add(floorMesh)

    const acrylicEdgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4d4d8,
      transparent: true,
      opacity: 0.48,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    })

    const clipMat = new THREE.MeshPhysicalMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.68,
      roughness: 0.18,
      clearcoat: 0.9,
    })

    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x222634,
      roughness: 0.62,
      metalness: 0.16,
    })

    const trayInnerMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.65,
      metalness: 0.15,
    })

    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.35,
      metalness: 0.35,
    })

    const coverTex = loadImageTexture(coverUrl, 'PORTADA', backUrl || trayUrl)
    const backTex = loadImageTexture(backUrl, 'CONTRAPORTADA', coverUrl || trayUrl)
    const rearTex = loadImageTexture(trayUrl, 'PORTADA TRASERA', backUrl || coverUrl)

    const discFallbackTex = createDiscFallbackTexture(title)
    const discBackTex = createDiscDataBackTexture()
    let loadedDiscTex = null
    if (discUrl) {
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin('anonymous')
      loadedDiscTex = loader.load(
        discUrl,
        () => {
          discFrontMat.map = loadedDiscTex
          discFrontMat.needsUpdate = true
        },
        undefined,
        () => {}
      )
      loadedDiscTex.colorSpace = THREE.SRGBColorSpace
      loadedDiscTex.anisotropy = 4
    }

    const rootGroup = new THREE.Group()
    scene.add(rootGroup)

    // --- BASE TRASERA ---
    const trayGroup = new THREE.Group()
    rootGroup.add(trayGroup)

    const backPlateGeo = new THREE.BoxGeometry(caseWidth, caseHeight, trayDepth)
    const backPlateMats = [
      acrylicEdgeMat,
      spineMat,
      acrylicEdgeMat,
      acrylicEdgeMat,
      trayInnerMat,
      new THREE.MeshStandardMaterial({ map: rearTex, roughness: 0.58 }),
    ]
    const backPlate = new THREE.Mesh(backPlateGeo, backPlateMats)
    backPlate.position.z = -trayDepth / 2
    backPlate.castShadow = true
    backPlate.receiveShadow = true
    trayGroup.add(backPlate)

    const spineGeo = new THREE.BoxGeometry(spineWidth, caseHeight + 0.02, trayDepth + 0.04)
    const spineMesh = new THREE.Mesh(spineGeo, spineMat)
    spineMesh.position.set(-caseWidth / 2 + spineWidth / 2 - 0.02, 0, -trayDepth / 2 + 0.01)
    spineMesh.castShadow = true
    trayGroup.add(spineMesh)

    const hRailGeo = new THREE.BoxGeometry(caseWidth + 0.05, railThick, trayDepth + 0.08)
    const topRail = new THREE.Mesh(hRailGeo, acrylicEdgeMat)
    topRail.position.set(0, caseHeight / 2 + 0.005, -trayDepth / 2 + 0.02)
    trayGroup.add(topRail)

    const bottomRail = new THREE.Mesh(hRailGeo, acrylicEdgeMat)
    bottomRail.position.set(0, -caseHeight / 2 - 0.005, -trayDepth / 2 + 0.02)
    trayGroup.add(bottomRail)

    const wellRingGeo = new THREE.RingGeometry(0.95, 1.02, 64)
    const wellRing = new THREE.Mesh(wellRingGeo, hubMat)
    wellRing.position.set(0.08, 0, 0.006)
    trayGroup.add(wellRing)

    const hubGeo = new THREE.CylinderGeometry(0.155, 0.165, 0.05, 36)
    hubGeo.rotateX(Math.PI / 2)
    const hubMesh = new THREE.Mesh(hubGeo, hubMat)
    hubMesh.position.set(0.08, 0, 0.025)
    trayGroup.add(hubMesh)

    // --- DISCO CD (frente con arte + reverso iridiscente real) ---
    const discGroup = new THREE.Group()
    discGroup.position.set(0.08, 0, 0.05)
    trayGroup.add(discGroup)

    const discFaceGeo = createDiscFaceGeometry(0.94, 0.17)
    const discFrontMat = new THREE.MeshPhysicalMaterial({
      map: discFallbackTex,
      roughness: 0.2,
      metalness: 0.55,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    })
    const discFrontMesh = new THREE.Mesh(discFaceGeo, discFrontMat)
    discFrontMesh.position.z = 0.012
    discFrontMesh.castShadow = true
    discGroup.add(discFrontMesh)

    const discBackMat = new THREE.MeshPhysicalMaterial({
      map: discBackTex,
      roughness: 0.14,
      metalness: 0.88,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    })
    const discBackMesh = new THREE.Mesh(discFaceGeo, discBackMat)
    discBackMesh.rotation.y = Math.PI
    discBackMesh.position.z = -0.012
    discBackMesh.castShadow = true
    discGroup.add(discBackMesh)

    const discRimGeo = new THREE.CylinderGeometry(0.94, 0.94, 0.024, 72, 1, true)
    discRimGeo.rotateX(Math.PI / 2)
    const discRimMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      roughness: 0.25,
      metalness: 0.8,
    })
    const discRimMesh = new THREE.Mesh(discRimGeo, discRimMat)
    discGroup.add(discRimMesh)

    // --- TAPA FRONTAL ABATIBLE ---
    const lidPivot = new THREE.Group()
    lidPivot.position.set(-caseWidth / 2 + spineWidth - 0.02, 0, 0.025)
    rootGroup.add(lidPivot)

    const artW = caseWidth - spineWidth - 0.04
    const artH = caseHeight - 0.05
    const artGeo = new THREE.PlaneGeometry(artW, artH)

    const coverArtMesh = new THREE.Mesh(
      artGeo,
      new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.45 })
    )
    coverArtMesh.position.set(artW / 2, 0, lidDepth + 0.003)
    lidPivot.add(coverArtMesh)

    const backArtMesh = new THREE.Mesh(
      artGeo,
      new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.55 })
    )
    backArtMesh.rotation.y = Math.PI
    backArtMesh.position.set(artW / 2, 0, -0.003)
    lidPivot.add(backArtMesh)

    const glossMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.09,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    })
    const glossMesh = new THREE.Mesh(artGeo, glossMat)
    glossMesh.position.set(artW / 2, 0, lidDepth + 0.007)
    lidPivot.add(glossMesh)

    const lidBorderGeo = new THREE.BoxGeometry(artW + 0.02, railThick * 0.85, lidDepth + 0.015)
    const lidTop = new THREE.Mesh(lidBorderGeo, acrylicEdgeMat)
    lidTop.position.set(artW / 2, artH / 2 + 0.005, lidDepth / 2)
    lidPivot.add(lidTop)

    const lidBottom = new THREE.Mesh(lidBorderGeo, acrylicEdgeMat)
    lidBottom.position.set(artW / 2, -artH / 2 - 0.005, lidDepth / 2)
    lidPivot.add(lidBottom)

    const lidRightGeo = new THREE.BoxGeometry(railThick * 0.9, artH + 0.03, lidDepth + 0.015)
    const lidRight = new THREE.Mesh(lidRightGeo, acrylicEdgeMat)
    lidRight.position.set(artW + 0.01, 0, lidDepth / 2)
    lidPivot.add(lidRight)

    const clipGeo = new THREE.BoxGeometry(0.055, 0.24, lidDepth + 0.025)
    ;[-0.72, 0, 0.72].forEach((yPos) => {
      const clip = new THREE.Mesh(clipGeo, clipMat)
      clip.position.set(artW + 0.02, yPos, lidDepth / 2)
      lidPivot.add(clip)
    })

    resetCameraRef.current = () => {
      camera.position.set(0, 0.18, 5.15)
      controls.target.set(0, 0, 0)
      controls.update()
    }

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth || 360
      const h = container.clientHeight || 340
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    const resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(container)

    let frameId = 0
    let currentLidAngle = 0
    let currentDiscX = 0

    const animate = () => {
      frameId = requestAnimationFrame(animate)

      const targetLidAngle = lidOpenRef.current ? -Math.PI * 0.64 : 0
      const targetDiscX = discOutRef.current ? 1.62 : 0

      currentLidAngle += (targetLidAngle - currentLidAngle) * 0.1
      currentDiscX += (targetDiscX - currentDiscX) * 0.1

      lidPivot.rotation.y = currentLidAngle
      discGroup.position.x = 0.08 + currentDiscX

      controls.update()
      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      controls.dispose()

      floorGeo.dispose()
      backPlateGeo.dispose()
      spineGeo.dispose()
      hRailGeo.dispose()
      wellRingGeo.dispose()
      hubGeo.dispose()
      discFaceGeo.dispose()
      discRimGeo.dispose()
      artGeo.dispose()
      lidBorderGeo.dispose()
      lidRightGeo.dispose()
      clipGeo.dispose()

      floorMat.dispose()
      backPlateMats.forEach((m) => m.dispose())
      coverArtMesh.material.dispose()
      backArtMesh.material.dispose()
      glossMat.dispose()
      acrylicEdgeMat.dispose()
      clipMat.dispose()
      spineMat.dispose()
      trayInnerMat.dispose()
      hubMat.dispose()
      discFrontMat.dispose()
      discBackMat.dispose()
      discRimMat.dispose()

      coverTex.dispose()
      backTex.dispose()
      rearTex.dispose()
      discFallbackTex.dispose()
      discBackTex.dispose()
      if (loadedDiscTex) loadedDiscTex.dispose()

      envRT.dispose()
      renderer.dispose()
    }
  }, [coverUrl, backUrl, discUrl, trayUrl, title])

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        className="h-72 w-full touch-none overflow-hidden rounded-2xl border border-neutral-800 bg-[radial-gradient(circle_at_50%_40%,#26252c_0%,#141418_62%,#0b0b0d_100%)] sm:h-80"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isOpen
                ? 'bg-amber-400 text-neutral-950'
                : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-800 dark:hover:bg-neutral-700'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            {isOpen ? 'Cerrar estuche' : 'Abrir estuche'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!discOut) setIsOpen(true)
              setDiscOut((prev) => !prev)
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              discOut
                ? 'bg-amber-400 text-neutral-950'
                : 'bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-800 dark:hover:bg-neutral-700'
            }`}
          >
            <Disc3 className="h-3.5 w-3.5" />
            {discOut ? 'Guardar CD' : 'Sacar CD'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => resetCameraRef.current?.()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Centrar
        </button>
      </div>

      <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
        Arrastra para girar (portada, contraportada y parte trasera) o haz zoom para acercar.
      </p>
    </div>
  )
}