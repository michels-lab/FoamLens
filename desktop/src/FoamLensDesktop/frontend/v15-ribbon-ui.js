/* FoamLens Desktop — compact Word-style ribbon navigation. */
const flRibbonState={activeTab:'home',installed:false};

function flRibbonUi(en,es){
  try{return flUi(en,es)}catch{return en}
}
function flRibbonIcon(name){
  const paths={
    home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-6h5v6"/>',
    folder:'<path d="M3 6.5h7l2 2h9v10H3z"/><path d="M3 6.5V5h7l2 2"/>',
    file:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    save:'<path d="M4 4h14l2 2v14H4z"/><path d="M7 4v6h9V4"/><rect x="8" y="14" width="8" height="6" rx="1"/>',
    case:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 5V3h8v2M8 10h8M8 14h5"/>',
    eye:'<path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
    pulse:'<path d="M3 13h4l2-6 4 11 2-6h6"/>',
    database:'<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/><path d="M4.5 11.5v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
    chart:'<path d="M4 20V5M4 20h16"/><path d="m7 16 4-5 3 2 5-7"/>',
    profile:'<path d="M4 19h16M5 16c2-6 5-8 8-5s4 1 6-5"/>',
    log:'<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
    viewFront:'<rect x="5" y="6" width="14" height="12" rx="2"/><path d="M12 3v8m-3-3 3 3 3-3"/>',
    viewBack:'<rect x="5" y="6" width="14" height="12" rx="2"/><path d="M12 21v-8m-3 3 3-3 3 3"/>',
    viewLeft:'<rect x="6" y="5" width="12" height="14" rx="2"/><path d="M3 12h9m-3-3 3 3-3 3"/>',
    viewRight:'<rect x="6" y="5" width="12" height="14" rx="2"/><path d="M21 12h-9m3-3-3 3 3 3"/>',
    viewTop:'<path d="M4 8 12 4l8 4-8 4z"/><path d="M12 12v8m-3-3 3 3 3-3"/>',
    viewBottom:'<path d="M4 16 12 12l8 4-8 4z"/><path d="M12 3v9m-3-6 3-3 3 3"/>',
    add:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>',
    grid:'<rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M12 4v16M3.5 12h17"/>',
    sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h8M16 18h4"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
    probe:'<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1"/>',
    slice:'<path d="m4 7 8-4 8 4-8 4z"/><path d="m4 12 8 4 8-4M4 17l8 4 8-4"/><path d="M7 10 17 15"/>',
    vector:'<path d="M4 18 18 4M12 4h6v6"/><path d="M5 8h5M8 5v5"/>',
    stream:'<path d="M3 8c4-5 7 5 11 0s5 0 7 1M3 15c4-5 7 5 11 0s5 0 7 1"/>',
    fit:'<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/><path d="M3 8l5-5M21 8l-5-5M3 16l5 5M21 16l-5 5"/>',
    reset:'<path d="M5 7V3M5 3h4"/><path d="M5 3a9 9 0 1 1-2 10"/>',
    flask:'<path d="M9 3h6M10 3v6l-6 10a1.5 1.5 0 0 0 1.3 2h13.4A1.5 1.5 0 0 0 20 19L14 9V3"/><path d="M7.5 15h9"/>',
    compare:'<path d="M7 5h13M17 2l3 3-3 3M17 19H4M7 16l-3 3 3 3"/>',
    delta:'<path d="M12 3 21 20H3z"/><path d="M8 16h8"/>',
    export:'<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 13v7h14v-7"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m5 18 5-5 3 3 2-2 4 4"/>',
    video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
    verify:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/><path d="m9 15 2 2 4-4"/>',
    sidebar:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    theme:'<path d="M20 15.5A8 8 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z"/>',
    language:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7M12 7h.01"/>'
  };
  return '<svg class="flRibbonIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.info)+'</svg>';
}
function flRibbonCameraDirection(id){
  const keys={Iso:['Isometric · X/Y/Z','Isométrica · X/Y/Z'],
    Front:['Front · view from +Z','Frontal · desde +Z'],
    Back:['Back · view from −Z','Posterior · desde −Z'],
    Left:['Left · view from −X','Izquierda · desde −X'],
    Right:['Right · view from +X','Derecha · desde +X'],
    Top:['Top · view from +Y','Superior · desde +Y'],
    Bottom:['Bottom · view from −Y','Inferior · desde −Y']};
  const suffix=String(id).replace(/^flRa(?:Quick|Camera)/,'');
  return keys[suffix]||null
}
function flRibbonActionHtml(id,icon,en,es,group,extraClass){
  const camera=flRibbonCameraDirection(id);
  const label=camera?camera[0]:en,spanLabel=camera?en:en;
  return '<button class="flRibbonAction '+(extraClass||'')+'" id="'+id+'" type="button" data-ri-en="'+spanLabel.replace(/"/g,'&quot;')+'" data-ri-es="'+es.replace(/"/g,'&quot;')+'" title="'+label.replace(/"/g,'&quot;')+'" aria-label="'+label.replace(/"/g,'&quot;')+'">'+flRibbonIcon(icon)+'<span class="flRibbonLabel">'+spanLabel+'</span></button>';
}
function flRibbonGroup(labelEn,labelEs,actions){
  return '<div class="flRibbonGroup'+(labelEn==='Camera shortcuts'?' flRibbonQuickCameraGroup':labelEn==='Capture'?' flRibbonCaptureGroup':'')+'"><div class="flRibbonActions">'+actions.join('')+'</div><div class="flRibbonGroupLabel" data-ri-en="'+labelEn+'" data-ri-es="'+labelEs+'">'+labelEn+'</div></div>';
}
function flRibbonTabHtml(key,icon,en,es){
  return '<button class="flRibbonTab'+(key==='home'?' active':'')+'" id="flRibbonTab-'+key+'" type="button" role="tab" data-ribbon-tab="'+key+'" aria-selected="'+(key==='home'?'true':'false')+'" data-ri-en="'+en+'" data-ri-es="'+es+'">'+flRibbonIcon(icon)+'<span>'+en+'</span></button>';
}
function flRibbonPanelHtml(key,groups){
  return '<div class="flRibbonPanel'+(key==='home'?' active':'')+'" id="flRibbonPanel-'+key+'" role="tabpanel" data-ribbon-panel="'+key+'">'+groups.join('')+'</div>';
}
function flRibbonBuild(){
  const tabs=[
    ['home','home','Home','Inicio'],['data','database','Data','Datos'],['field','cube','3D / Field','3D / Campo'],
    ['analysis','flask','Analysis','Análisis'],['export','export','Export','Exportar'],['view','eye','View','Vista']
  ].map(x=>flRibbonTabHtml(...x)).join('');

  const home=[
    flRibbonGroup('File','Archivo',[
      flRibbonActionHtml('flRaOpenFiles','file','Open files','Abrir archivos'),
      flRibbonActionHtml('flRaOpenFolder','folder','Open folder','Abrir carpeta'),
      flRibbonActionHtml('flRaSaveWorkspace','save','Save','Guardar'),
      flRibbonActionHtml('flRaOpenWorkspace','folder','Workspace','Workspace')
    ]),
    flRibbonGroup('Project','Proyecto',[
      flRibbonActionHtml('flRaOverview','home','Overview','Resumen'),
      flRibbonActionHtml('flRaCases','case','Cases','Casos'),
      flRibbonActionHtml('flRaReview','eye','Review','Revisar'),
      flRibbonActionHtml('flRaLive','pulse','Live','En vivo')
    ]),
    // Product-wide About and Updates belong in permanent application chrome.
  ];
  const data=[
    flRibbonGroup('Data','Datos',[
      flRibbonActionHtml('flRaCatalog','database','Catalog','Catálogo'),
      flRibbonActionHtml('flRaDataProfiles','profile','Profiles','Perfiles'),
      flRibbonActionHtml('flRaDataTimeSeries','chart','Time series','Series'),
      flRibbonActionHtml('flRaDataLogs','log','Solver logs','Logs solver'),
      flRibbonActionHtml('flRaDataCompare','compare','Compare curves','Comparar curvas'),
      flRibbonActionHtml('flRaSelectAll','case','Select all','Seleccionar todo'),
      flRibbonActionHtml('flRaShowSeries','eye','Show series','Mostrar series'),
      flRibbonActionHtml('flRaClear','reset','Clear','Limpiar','','danger')
    ])
  ];
  const field=[
    flRibbonGroup('Capture','Captura',[
      flRibbonActionHtml('flRaPhotoHd','image','HD Photo','Foto HD'),
      flRibbonActionHtml('flRaFieldVideo','video','Export video','Exportar video')
    ]),
    flRibbonGroup('Views','Vistas',[
      flRibbonActionHtml('flRaFieldWorkspace','cube','3D','3D'),
      flRibbonActionHtml('flRaInspector','sliders','Inspector','Inspector')
    ]),
    flRibbonGroup('Camera shortcuts','Cámaras',[ 
      flRibbonActionHtml('flRaQuickIso','cube','Isometric','Isométrica'),
      flRibbonActionHtml('flRaQuickFront','viewFront','Front','Frontal'),
      flRibbonActionHtml('flRaQuickBack','viewBack','Back','Posterior'),
      flRibbonActionHtml('flRaQuickLeft','viewLeft','Left','Izquierda'),
      flRibbonActionHtml('flRaQuickRight','viewRight','Right','Derecha'),
      flRibbonActionHtml('flRaQuickTop','viewTop','Top','Superior'),
      flRibbonActionHtml('flRaQuickBottom','viewBottom','Bottom','Inferior')
    ]),
    flRibbonGroup('Inspect','Inspeccionar',[
      flRibbonActionHtml('flRaProbe','probe','Probe','Sonda'),
      flRibbonActionHtml('flRaProfileLine','profile','Profile line','Línea perfil'),
      flRibbonActionHtml('flRaSlice','slice','Slice','Corte'),
      flRibbonActionHtml('flRaVectors','vector','Vectors','Vectores'),
      flRibbonActionHtml('flRaStreamlines','stream','Streamlines','Corrientes')
    ]),
    flRibbonGroup('Compare','Comparar',[
      flRibbonActionHtml('flRaCompare3D','compare','Compare 3D','Comparar 3D'),
      flRibbonActionHtml('flRaCompareAddView','add','Add view','Añadir vista'),
      flRibbonActionHtml('flRaCompareConfig','sliders','Configure','Configurar'),
      flRibbonActionHtml('flRaSwapAB','compare','Swap A/B','Intercambiar A/B'),
      flRibbonActionHtml('flRaCopyAToB','sliders','Copy A→B','Copiar A→B'),
      flRibbonActionHtml('flRaCompareDifference','delta','Strict 3D Δ','Δ 3D estricta')
    ]),
    flRibbonGroup('Camera','Cámara',[
      flRibbonActionHtml('flRaLinkCameras','compare','Link cameras','Enlazar cámaras'),
      flRibbonActionHtml('flRaResyncCameras','reset','Re-sync','Re-sincronizar'),
      flRibbonActionHtml('flRaVisualSync','sliders','Visual sync','Sync visual'),
      flRibbonActionHtml('flRaFitAll','fit','Fit all','Ajustar todas'),
      flRibbonActionHtml('flRaResetCamera','reset','Reset','Restablecer'),
      flRibbonActionHtml('flRaCameraIso','cube','Isometric','Isométrica'),
      flRibbonActionHtml('flRaCameraFront','viewFront','Front','Frontal'),
      flRibbonActionHtml('flRaCameraBack','viewBack','Back','Posterior'),
      flRibbonActionHtml('flRaCameraLeft','viewLeft','Left','Izquierda'),
      flRibbonActionHtml('flRaCameraRight','viewRight','Right','Derecha'),
      flRibbonActionHtml('flRaCameraTop','viewTop','Top','Superior'),
      flRibbonActionHtml('flRaCameraBottom','viewBottom','Bottom','Inferior')
    ])
  ];
  const analysis=[
    flRibbonGroup('Analysis','Análisis',[
      flRibbonActionHtml('flRaAnalysisGeneral','flask','General','General'),
      flRibbonActionHtml('flRaCoupling','compare','Coupling','Acoplamiento'),
      flRibbonActionHtml('flRaFront','profile','Front track','Frente'),
      flRibbonActionHtml('flRaDifference','delta','2D Curve Δ','Δ de curvas 2D')
    ]),
    flRibbonGroup('Fields','Campos',[
      flRibbonActionHtml('flRaMapping','grid','Mapping','Mapeo'),
      flRibbonActionHtml('flRaPhaseMomentum','vector','Phase / Mom.','Fase / Mom.')
    ]),
    flRibbonGroup('Results','Resultados',[
      flRibbonActionHtml('flRaAnalysisTimeResult','chart','Open Time Series','Abrir Series temporales'),
      flRibbonActionHtml('flRaAnalysisProfileResult','profile','Open Spatial Profile','Abrir Perfil espacial')
    ])
  ];
  const exp=[
    flRibbonGroup('Figures','Figuras',[
      flRibbonActionHtml('flRaExportPng','image','PNG','PNG'),
      flRibbonActionHtml('flRaExportSvg','image','SVG','SVG'),
      flRibbonActionHtml('flRaExportCsv','database','CSV','CSV'),
      flRibbonActionHtml('flRaExportThesis','image','Thesis','Tesis'),
      flRibbonActionHtml('flRaExportMulti','grid','Multi-panel','Multipanel')
    ]),
    flRibbonGroup('Animation','Animación',[
      flRibbonActionHtml('flRaExportFrames','image','PNG sequence','Secuencia PNG'),
      flRibbonActionHtml('flRaVerifyFrames','verify','Verify scientific ZIP','Verificar ZIP científico'),
      flRibbonActionHtml('flRaExportVideo','video','Video','Video')
    ])
  ];
  const view=[
    flRibbonGroup('Panels','Paneles',[
      flRibbonActionHtml('flRaSidebar','sidebar','Sidebar','Panel lateral'),
      flRibbonActionHtml('flRaViewFit','fit','Fit','Ajustar'),
      flRibbonActionHtml('flRaPerformance','pulse','Performance','Rendimiento'),
      flRibbonActionHtml('flRaViewNames','sliders','View names','Nombres vistas'),
      flRibbonActionHtml('flRaResetLayout','reset','Reset layout','Restablecer diseño'),
      flRibbonActionHtml('flRaHelp','info','Help','Ayuda')
    ]),
    flRibbonGroup('Appearance','Apariencia',[
      flRibbonActionHtml('flRaTheme','theme','Theme','Tema'),
      flRibbonActionHtml('flRaLanguage','language','Language','Idioma')
    ])
  ];

  return '<section class="flRibbon" id="flRibbon" aria-label="FoamLens ribbon">'+
    '<div class="flRibbonTabRow"><div class="flRibbonTabs" role="tablist">'+tabs+'</div><div class="flRibbonTrailHost" id="flRibbonTrailHost"></div></div>'+
    '<div class="flRibbonPanels">'+
      flRibbonPanelHtml('home',home)+flRibbonPanelHtml('data',data)+flRibbonPanelHtml('field',field)+
      flRibbonPanelHtml('analysis',analysis)+flRibbonPanelHtml('export',exp)+flRibbonPanelHtml('view',view)+
    '</div>'+
    '<div class="flRibbonContextHost" id="flRibbonContextHost"></div>'+
  '</section>';
}
function flRibbonCss(){
  return [
    'body.flRibbonReady #modeNavBar{display:none!important}',
    'body.flRibbonReady .top{min-height:44px;padding:7px 14px;flex-wrap:nowrap}',
    'body.flRibbonReady .top h2{font-size:14px}',
    'body.flRibbonReady .top .sub{font-size:var(--fl-ui-control,13px);margin-top:2px}',
    'body.flRibbonReady .top .tools{display:none!important}',
    'body.flRibbonReady.appMode-data .datasetTabs,body.flRibbonReady.appMode-analysis .datasetTabs{display:none!important}',
    'body.flRibbonReady.appMode-data #dataViewTitle,body.flRibbonReady.appMode-analysis #dataViewTitle{display:none!important}',
    'body.flRibbonReady .app{--flChromeTop:58px;--flRibbonHeight:86px}',
    'body.flRibbonReady .main{padding-top:calc(var(--flChromeTop) + var(--flRibbonHeight));grid-template-rows:minmax(0,1fr) 40px;overflow:hidden}',
    'body.flRibbonReady .main>.top{position:fixed!important;left:0;right:0;top:0;width:100%;height:var(--flChromeTop);min-height:var(--flChromeTop);z-index:500;box-sizing:border-box}',
    'body.flRibbonReady .sidebar{margin-top:calc(var(--flChromeTop) + var(--flRibbonHeight));height:calc(100vh - var(--flChromeTop) - var(--flRibbonHeight));box-sizing:border-box;overflow-y:auto}',
    'body.flRibbonReady .sidebarResizeHandle{top:calc(var(--flChromeTop) + var(--flRibbonHeight))}',
    'body.flRibbonReady .sidebarToggle{top:calc(var(--flChromeTop) + var(--flRibbonHeight) + 10px);z-index:430}',
    'body.flRibbonReady .app.sidebarCollapsed .sidebarToggle{top:calc(var(--flChromeTop) + var(--flRibbonHeight) + 11px);left:10px;transform:none;position:fixed}',
    'body.flRibbonReady .sidebar,.main>.top,#flRibbon{transition:none}',
    '.flRibbon{position:fixed;left:0;right:0;top:var(--flChromeTop,58px);width:100%;box-sizing:border-box;z-index:390;border-bottom:1px solid var(--line);background:var(--panel);box-shadow:0 4px 18px rgba(18,32,51,.045);min-width:0}',
    'body.dark .flRibbon{box-shadow:0 4px 18px rgba(0,0,0,.18)}',
    'body.flRibbonReady{--fl-ui-control:13px;--fl-ui-secondary:12px}body.flRibbonReady :is(.sidebar,.fwControlsDrawer,.flRibbonCameraTools) :is(button,select,input:not([type=checkbox]):not([type=radio]),textarea){font-family:inherit;font-size:var(--fl-ui-control)}body.flRibbonReady :is(.sidebar,.fwControlsDrawer) :is(.field label,.smallnote,.badge){font-size:var(--fl-ui-secondary)}#flFieldContextShelf .flRibbonCameraTools :is(select,input:not([type=checkbox]):not([type=radio])){width:auto;min-width:0;max-width:100%;min-height:32px;font-size:var(--fl-ui-control);padding:4px 8px}#flFieldContextShelf .flRibbonCameraTools label{font-size:var(--fl-ui-control)}',
    '.flRibbonTabRow{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:32px;padding:0 10px;border-bottom:1px solid var(--line);background:var(--panel2)}',
    '.flRibbonTabs{display:flex;align-items:stretch;gap:1px;overflow-x:auto;scrollbar-width:thin;min-width:0}',
    '.flRibbonTab{display:flex;align-items:center;gap:5px;min-width:max-content;padding:7px 10px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--muted);font-size:var(--fl-ui-control,13px);font-weight:780;border-radius:7px 7px 0 0}',
    '.flRibbonTab .flRibbonIcon{width:13px;height:13px}',
    '.flRibbonTab:hover{background:var(--panel);color:var(--text)}',
    '.flRibbonTab.active{color:var(--accent);background:var(--panel);border-bottom-color:var(--accent)}',
    '.flRibbonTrailHost{min-width:0;display:flex;justify-content:flex-end}.flRibbonTrailHost .contextTrail{display:block;max-width:280px;font-size:var(--fl-ui-control,13px)}',
    '.flRibbonPanels{min-height:40px;overflow:visible}',
    '.flRibbonPanel{display:none;align-items:center;gap:4px;min-height:40px;padding:3px 10px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}',
    '#flRibbonPanel-field.active{display:flex;align-items:center;flex-wrap:nowrap;align-content:center;overflow-x:auto;overflow-y:hidden;row-gap:0;min-height:40px;padding:4px 10px;gap:6px}',
    '#flRibbonPanel-field .flRibbonGroup{padding:0 8px 0 0;border:0;min-height:32px;align-items:center}',
    '#flRibbonPanel-field .flRibbonGroupLabel{display:none}',
    '#flRibbonPanel-field .flRibbonActions{gap:2px;align-items:center}',
    '#flRibbonPanel-field .flRibbonAction{flex-direction:row;gap:5px;min-width:0;max-width:none;min-height:31px;padding:5px 8px;white-space:nowrap}',
    '#flRibbonPanel-field .flRibbonIcon{width:14px;height:14px}',
    '#flRibbonPanel-field .flRibbonLabel{font-size:var(--fl-ui-control,13px);max-width:none;white-space:nowrap}',
    '#flRibbonPanel-field .flRibbonTimeGroup{min-width:290px;max-width:none;flex:1 1 380px}',
    '#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport{min-width:0;flex:1 1 300px;grid-template-columns:auto auto auto minmax(70px,1fr) auto auto}',
    '#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport input[type="range"]{min-width:65px}',
    // Keep all controls accessible within the main row. Under laptop widths,
    // turn Field actions into labeled-on-hover icons; Camera shortcuts stay
    // visible down to tablet widths, then live in the Camera subbar.
    '@media(max-width:1460px){#flRibbonPanel-field .flRibbonGroup:not(.flRibbonTimeGroup):not(.flRibbonCaptureGroup) .flRibbonLabel{display:none}#flRibbonPanel-field .flRibbonGroup:not(.flRibbonTimeGroup):not(.flRibbonCaptureGroup) .flRibbonAction{width:29px;min-width:29px;max-width:29px;padding:4px;justify-content:center}#flRibbonPanel-field .flRibbonGroup{padding-right:4px}#flRibbonPanel-field .flRibbonActions{gap:1px}#flRibbonPanel-field .flRibbonTimeGroup{min-width:210px;flex:1 1 240px}#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport{min-width:0;flex:1 1 210px;gap:3px;grid-template-columns:auto auto auto minmax(42px,1fr) auto auto}#flFieldContextTabs .flFieldContextTab{padding:5px 7px}}',
    '@media(max-width:1200px){#flRibbonPanel-field .flRibbonQuickCameraGroup{display:none!important}#flRibbonPanel-field .flRibbonTimeGroup{flex:0 0 472px}#flFieldContextShelf .flRibbonCameraTools .fvNavPresets>summary{font-size:var(--fl-ui-control,13px)}}',
    '@media(max-width:760px){#flRibbonPanel-field .flRibbonQuickCameraGroup{display:none}#flRibbonPanel-field .flRibbonTimeGroup{min-width:300px;flex:0 0 auto}#flFieldContextTabs .flFieldContextTab{font-size:var(--fl-ui-control,13px);padding:5px 5px}}',
    '#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonAction{min-width:43px!important;width:auto!important;max-width:none!important;padding:5px 7px!important;gap:4px}',
    '#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonLabel{display:inline!important;font-size:var(--fl-ui-control,13px);max-width:none}',
    '#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonIcon{width:14px;height:14px}',
    '#flRibbonPanel-field .flRibbonTimeGroup{min-width:472px;flex:0 0 472px}',
    '#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport{box-sizing:border-box;min-width:460px;width:460px;max-width:none;flex:0 0 460px;gap:5px;grid-template-columns:32px 106px 32px minmax(78px,1fr) max-content 66px}',
    '#flRibbonPanel-field .fwTimeTransport .btn{box-sizing:border-box;white-space:nowrap;word-break:normal;overflow:visible;text-overflow:clip}#flRibbonPanel-field #fwTimePlay{min-width:106px!important;width:106px!important;max-width:none!important;padding:7px 8px!important;font-size:var(--fl-ui-control,13px)!important;text-align:center;justify-content:center;flex-shrink:0}',
    // The legacy Field Workspace @media(max-width:900px) moved these
    // controls into grid row two. The Ribbon's fixed 6-column transport
    // gives row two a 28px first track, clipping the true measured clock.
    // Keep all six controls on one real row at compact viewport widths.
    '#flRibbonPanel-field .fwTimeReadout,#flRibbonPanel-field #fwTimeSpeed{grid-row:auto;min-width:max-content}',
    '#flRibbonPanel-field .flRibbonQuickCameraGroup{flex:0 0 auto}',
    // Keep 7 semantic camera controls without crushing playback on laptops.
    // Full directional names are always in the Camera shelf; quick buttons
    // show distinct icons and retain bilingual aria-label/title below 1460px.
    '@media(max-width:1800px){#flRibbonPanel-field .flRibbonGroup:not(.flRibbonTimeGroup):not(.flRibbonQuickCameraGroup):not(.flRibbonCaptureGroup) .flRibbonLabel{display:none}#flRibbonPanel-field .flRibbonGroup:not(.flRibbonTimeGroup):not(.flRibbonQuickCameraGroup):not(.flRibbonCaptureGroup) .flRibbonAction{width:29px;min-width:29px;max-width:29px;padding:4px;justify-content:center}}',
    '@media(max-width:1460px){#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonLabel{display:inline!important;font-size:var(--fl-ui-control,13px)!important}#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonAction{width:auto!important;min-width:59px!important;max-width:none!important;padding:4px 7px!important;gap:4px!important}}',
    'body.flRibbonReady.appMode-field .fwWorkspaceBar{display:none!important}',
    'body.flRibbonReady.appMode-field .fwHeader{display:none!important}',
    // The Field 3D header already owns the only visible +Add view action. Keep
    // its original button, but avoid presenting a second Ribbon copy.
    'body.flRibbonReady.appMode-field:has(.fwGrid:not(.layout-plot) #fwAdd3DViewVisible) #flRaCompareAddView{display:none!important}',
    'body.flRibbonReady.appMode-field .fwHeader h2{font-size:14px}',
    'body.flRibbonReady.appMode-field .fwHeader p{display:none}',
    '.flRibbonPanel.active{display:flex}',
    '.flRibbonGroup{position:relative;display:flex;align-items:center;padding:0 8px 0 0;border-right:1px solid var(--line);flex:0 0 auto;min-width:0}',
    '.flRibbonGroup:last-child{border-right:0}',
    '.flRibbonActions{display:flex;align-items:stretch;gap:3px}',
    '.flRibbonGroupLabel{display:none}',
    '.flRibbonGroupTitle{display:none!important}',
    '.flRibbonAction{min-width:0;max-width:none;min-height:31px;padding:5px 9px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--text);display:flex;flex-direction:row;align-items:center;justify-content:center;gap:5px;line-height:1.15;white-space:nowrap}',
    '.flRibbonAction:hover{border-color:var(--line);background:var(--accentSoft);color:var(--accent)}',
    '.flRibbonAction.active{border-color:color-mix(in srgb,var(--accent) 52%,var(--line));background:var(--accentSoft);color:var(--accent)}',
    '.flRibbonAction.danger{color:var(--danger)}',
    '.flRibbonAction.flScopeHidden{display:none!important}',
    '.flRibbonGroup.flScopeHidden{display:none!important}',
    '.flRibbonTimeGroup{min-width:300px;max-width:100%;flex:0 0 auto}',
    '.flRibbonTimeGroup .flRibbonActions{align-items:center;display:flex;flex-wrap:nowrap;gap:6px;width:100%}',
    '.flRibbonTimeGroup .fwTimeTransport{margin:0;min-width:300px;flex:0 0 320px;width:320px;grid-template-columns:auto auto auto minmax(70px,1fr) auto auto;gap:5px}',
    '.flRibbonTimeGroup .fwTimeTransport .btn{min-height:30px;padding:4px 7px;font-size:var(--fl-ui-control,13px)}',
    '.flRibbonTimeGroup .fwTimeTransport input[type="range"]{min-width:110px}',
    '.flRibbonTimeGroup .fwTimeReadout{font-size:var(--fl-ui-control,13px)}',
    '.flRibbonTimeGroup .fwTimeTransport select{min-width:58px;height:30px;padding:4px 5px;font-size:var(--fl-ui-control,13px)}',
    '.flRibbonTimeGroup .flRibbonCacheField{display:grid;grid-template-columns:auto minmax(78px,auto);align-items:center;gap:4px;min-width:132px;margin:0!important}',
    '.flRibbonTimeGroup .flRibbonCacheField label{font-size:var(--fl-ui-control,13px)!important;margin:0!important;color:var(--muted)}',
    '.flRibbonTimeGroup .flRibbonCacheField select{height:30px!important;min-width:78px!important;padding:4px 6px!important;font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonTimeGroup .flRibbonCacheReadout{font-size:var(--fl-ui-control,13px);min-width:116px;white-space:nowrap;color:var(--muted)}',

    '.flFieldContextTabs{display:flex;align-items:center;gap:3px;margin:0 1px;padding:0;flex:0 0 auto}',
    '.flFieldContextTabs.flScopeHidden{display:none!important}',
    '.flFieldContextTab{padding:6px 10px;min-height:31px;border:1px solid var(--line);border-radius:8px;background:var(--panel2);font-size:var(--fl-ui-control,13px);font-weight:750;color:var(--text)}',
    '.flFieldContextTab.active{background:var(--accentSoft);color:var(--accent);border-color:var(--accent)}',
    '.flFieldContextShelf{display:flex;align-items:center;gap:5px;min-width:0;padding:4px 12px;border-top:1px solid var(--line);min-height:38px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}',
    'body:not(.appMode-field) .flFieldContextShelf{display:none!important}',
    '.flFieldContextShelf.hidden{display:none!important}',
    '.flFieldContextShelf>.flRibbonGroup{display:none!important;border-right:0}',
    '.flFieldContextShelf>.flRibbonGroup.flSubbarActive{display:flex!important;align-items:center;flex:0 0 auto;padding:0;max-height:67px}',
    '.flFieldContextShelf .flRibbonGroupLabel{display:none}',
    'body.appMode-field #flFieldContextShelf:not(.hidden){display:flex!important;flex-wrap:wrap!important;align-items:center!important;align-content:flex-start!important;overflow:visible!important;max-height:none!important;height:auto!important;gap:5px 8px;padding:5px 10px;box-sizing:border-box;min-width:0;max-width:100%}',
    'body.appMode-field #flFieldContextShelf:not(.hidden)>.flRibbonGroup.flSubbarActive{display:flex!important;flex:1 1 100%!important;flex-wrap:wrap!important;max-height:none!important;min-width:0;max-width:100%}',
    'body.appMode-field #flFieldContextShelf:not(.hidden)>.flRibbonGroup.flSubbarActive .flRibbonActions{display:flex!important;flex-wrap:wrap!important;min-width:0;max-width:100%;gap:4px}',
    'body.appMode-field #flFieldContextShelf.flCameraToolsActive:not(.hidden) .flRibbonCameraTools{display:flex!important;flex:1 1 100%!important;flex-wrap:wrap!important;max-width:100%;min-width:0;gap:5px}',
    'body.appMode-field #flFieldContextShelf.flCameraToolsActive:not(.hidden) .flRibbonCameraTools .fvToolRow{display:flex!important;flex-wrap:wrap!important;max-width:100%;gap:4px}',
    'body.appMode-field #flFieldContextShelf:not(.hidden) [data-fl-shelf-group="camera"]{order:-2}',
    'body.appMode-field #flFieldContextShelf:not(.hidden) [data-fl-shelf-group="camera"] .flRibbonAction:not(.flScopeHidden){display:inline-flex!important;flex:0 0 auto!important;min-height:32px!important;min-width:32px!important;max-width:none!important;width:auto!important;height:auto!important;box-sizing:border-box;visibility:visible!important}',
    'body.appMode-field #flRibbonPanel-field.active .flRibbonCaptureGroup .flRibbonAction:not(.flScopeHidden){visibility:visible!important;display:inline-flex!important;flex:0 0 auto!important;min-height:34px!important;width:auto!important;min-width:86px!important;max-width:none!important;padding:5px 10px!important;border:1px solid var(--accent);background:var(--accentSoft);white-space:nowrap}',
    '#flRibbonPanel-field .flRibbonCaptureGroup .flRibbonLabel{display:inline!important;visibility:visible!important;font-size:var(--fl-ui-control,13px)!important;white-space:nowrap}',
    'body.appMode-field #flFieldContextShelf:not(.hidden) .flRibbonCameraTools{order:-1}',
    '.flFieldContextShelf .flRibbonActions{gap:3px;align-items:center}',
    '.flFieldContextShelf .flRibbonAction{flex-direction:row;min-width:0;max-width:none;min-height:30px;padding:4px 8px;gap:4px}',
    '.flFieldContextShelf .flRibbonIcon{width:14px;height:14px}',
    '.flFieldContextShelf .flRibbonLabel{font-size:var(--fl-ui-control,13px);max-width:none;white-space:nowrap}',
    '#flFieldContextShelf .flRibbonCameraTools{display:none;margin:0;padding:0;border:0;border-radius:0;background:transparent;max-width:none;flex:0 0 auto}',
    '#flFieldContextShelf.flCameraToolsActive .flRibbonCameraTools{display:flex}',
    '#flFieldContextShelf .flRibbonCameraTools .fvToolRow{flex-wrap:nowrap}',
    '#flFieldContextShelf .flRibbonCameraTools .btn{font-size:var(--fl-ui-control,13px);min-height:30px;padding:4px 7px}',
    '#flFieldContextShelf .flRibbonCameraTools .fvNavPresets{display:block;position:relative;margin:0}#flFieldContextShelf .flRibbonCameraTools .fvNavPresets>summary{padding:7px 10px;font-size:var(--fl-ui-control,13px);font-weight:800;white-space:nowrap;cursor:pointer}#flFieldContextShelf .flRibbonCameraTools .fvNavPresets[open] .fvPresetRow{position:absolute;z-index:1200;top:calc(100% + 6px);left:0;min-width:380px;max-width:min(600px,calc(100vw - 30px));padding:10px;border:1px solid var(--line);border-radius:12px;background:var(--panel);box-shadow:0 15px 35px rgba(0,0,0,.4);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}#flFieldContextShelf .flRibbonCameraTools .fvNavPresets .fvPresetRow .btn{font-size:var(--fl-ui-control,13px);text-align:left;min-height:34px;padding:6px 10px}#flFieldContextShelf .flRibbonCameraTools [data-fv-view].active,#flRibbonPanel-field .flRibbonQuickCameraGroup .flRibbonAction.active{background:var(--accentSoft)!important;border-color:var(--accent)!important;color:var(--text)!important}',
    '#flFieldContextShelf .flRibbonProfileSamples{margin:0!important;display:flex;align-items:center;gap:6px;flex:0 0 auto}',
    '#flFieldContextShelf .flRibbonProfileSamples label{font-size:var(--fl-ui-control,13px)!important;margin:0!important;color:var(--muted)}',
    '#flFieldContextShelf .flRibbonProfileSamples input{width:66px;min-height:29px;padding:4px 6px;font-size:var(--fl-ui-control,13px)}',
    '#flFieldContextShelf #fwClear3DProfile{font-size:var(--fl-ui-control,13px);min-height:30px;padding:4px 8px;border-radius:8px}',
    '#flFieldContextShelf #fw3DProfileStatus{margin:0;max-width:240px;font-size:var(--fl-ui-control,13px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.flRibbonCacheAdvanced{position:relative;flex:0 0 auto;align-self:center}',
    '.flRibbonCacheAdvanced>summary{padding:7px 10px;border:1px solid var(--line);border-radius:9px;font-size:var(--fl-ui-control,13px);cursor:pointer}',
    '.flRibbonCacheAdvanced[open]{flex:0 0 auto;display:block;padding:0}',
    '.flRibbonCachePopover{display:none;position:fixed;z-index:950;top:var(--flCacheTop,147px);left:var(--flCacheLeft,340px);width:252px;max-width:calc(100vw - 24px);padding:13px;box-sizing:border-box;grid-template-columns:minmax(0,1fr);gap:10px;border:1px solid var(--line);border-radius:12px;background:var(--panel);box-shadow:0 16px 38px rgba(0,0,0,.32)}',
    '#flRibbonCacheAdvanced[open] .flRibbonCachePopover{display:grid}',
    '.flRibbonCachePopover .flRibbonCacheField{display:grid;grid-template-columns:1fr;gap:5px;width:100%;min-width:0!important}',
    '.flRibbonCachePopover .flRibbonCacheField label{font-size:var(--fl-ui-control,13px)!important;white-space:normal}',
    '.flRibbonCachePopover .flRibbonCacheField select{width:100%;height:34px!important;min-width:0!important;font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonCachePopover .flRibbonCacheReadout{display:block;min-width:0;white-space:normal;font-size:var(--fl-ui-control,13px);line-height:1.4}',
    '.flRibbonCacheAdvanced>summary{white-space:nowrap;list-style:none}',
    '.flRibbonCacheAdvanced>summary::-webkit-details-marker{display:none}',
    '.flRibbonFieldOptionsGroup{min-width:150px}',
    '.flRibbonFieldOptionsGroup .flRibbonActions{align-items:center}',
    '.flRibbonFieldOptionsGroup .fwSplitChooser{margin:0;display:flex;align-items:center;gap:5px}',
    '.flRibbonFieldOptionsGroup .fwSplitChooser.hidden{display:none!important}',
    '.flRibbonFieldOptionsGroup .fwSplitChooser label{font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonFieldOptionsGroup .fwSplitChooser select{height:30px!important;min-width:112px!important;padding:4px 6px!important;font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonIcon{width:17px;height:17px;display:block;flex:none}',
    '.flRibbonLabel{font-size:var(--fl-ui-control,13px);font-weight:750;text-align:left;white-space:nowrap;max-width:none;line-height:1.15}',
    '.flRibbonContextHost{border-top:1px solid var(--line);padding:3px 10px;background:var(--panel2);min-height:27px;display:flex;align-items:center;overflow-x:auto}',
    '.flRibbonContextHost.hidden{display:none!important}',
    '.flRibbonContextHost .globalContextBar{width:100%;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;min-height:0!important}',
    '.flRibbonContextHost .contextProject span,.flRibbonContextHost .contextCompact label{font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonContextHost .contextProject b{font-size:var(--fl-ui-control,13px)!important}',
    '.flRibbonContextHost select{padding:4px 7px!important;font-size:var(--fl-ui-control,13px)!important;min-height:29px!important}',
    '.flRibbonContextHost .contextActions .btn{padding:4px 7px!important;font-size:var(--fl-ui-control,13px)!important;border-radius:7px!important}',
    '@media(max-width:980px){.flRibbonTrailHost{display:none}.flRibbonAction{padding-inline:7px}.flRibbonLabel{font-size:var(--fl-ui-control,13px)}.flRibbonPanel{min-height:40px}.flRibbonPanels{min-height:40px}}',
    
// Field commands may not paint on top of the transport or context tabs:
// each group has intrinsic width and wraps to a new measured ribbon row.
'#flRibbonPanel-field.active{flex-wrap:wrap!important;align-content:flex-start!important;overflow:visible!important;row-gap:6px!important;column-gap:10px!important;padding-bottom:7px!important}',
'#flRibbonPanel-field .flRibbonGroup{flex-shrink:0!important;min-width:max-content!important}',
'#flRibbonPanel-field .flRibbonTimeGroup{flex:0 0 auto!important;width:auto!important;max-width:100%!important}',
'#flRibbonPanel-field .flRibbonTimeGroup .flRibbonActions{display:flex!important;flex-wrap:wrap!important;width:auto!important;max-width:100%!important;gap:7px!important}',
'#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport{box-sizing:border-box!important;flex:0 1 460px!important;width:min(460px,calc(100vw - 35px))!important;min-width:0!important;max-width:100%!important;grid-template-columns:32px 106px 32px minmax(55px,1fr) max-content 66px!important}',
'#flRibbonPanel-field .flRibbonCacheAdvanced{flex:0 0 auto!important;min-width:max-content!important}',
'#flRibbonPanel-field #flFieldContextTabs{flex:0 0 auto;white-space:nowrap}',
'@media(max-width:600px){#flRibbonPanel-field .flRibbonTimeGroup{min-width:0!important;width:100%!important}#flRibbonPanel-field .flRibbonTimeGroup .fwTimeTransport{width:100%!important;grid-template-columns:28px 94px 28px minmax(40px,1fr) max-content 60px!important}#flRibbonPanel-field #fwTimePlay{width:94px!important;min-width:94px!important;font-size:var(--fl-ui-control,13px)!important}}',
    '@media(max-width:640px){.flRibbonContextHost{display:none}.flRibbonAction{padding-inline:6px}.flRibbonIcon{width:15px;height:15px}.flRibbonTab{padding-inline:7px}}'
  ].join('');
}
function flRibbonSelectTab(key){
  if(!document.getElementById('flRibbonTab-'+key))key='home';
  flRibbonState.activeTab=key;
  document.querySelectorAll('.flRibbonTab').forEach(b=>{const on=b.dataset.ribbonTab===key;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});
  document.querySelectorAll('.flRibbonPanel').forEach(p=>p.classList.toggle('active',p.dataset.ribbonPanel===key));
  window.FoamLensRibbonMeasureChrome?.();
}
function flRibbonClick(id){
  const el=document.getElementById(id);if(!el||el.disabled)return false;el.click();return true
}
function flRibbonMode(mode,tab){
  if(tab)flRibbonSelectTab(tab);
  try{setAppMode(mode)}catch{flRibbonClick('mode'+String(mode).charAt(0).toUpperCase()+String(mode).slice(1))}
}
function flRibbonOpenDataView(view){
  flRibbonSelectTab('data');
  try{setAppMode('data');setDataView(view)}catch(error){console.error(error)}
  flRibbonSyncStates();
}
function flRibbonData(tabId,tabKey){
  flRibbonSelectTab(tabKey||'data');try{setAppMode('data')}catch{};requestAnimationFrame(()=>flRibbonClick(tabId))
}
function flRibbonOpenData2DCompare(){
  flRibbonSelectTab('data');
  try{setAppMode('data')}catch{}
  if(typeof currentDataView==='string'&&currentDataView==='catalog'){
    const defaultView=document.getElementById('timeSeriesTab');
    if(defaultView&&!defaultView.disabled)defaultView.click()
  }
  requestAnimationFrame(()=>{
    // Profiles/Time Series already have an in-context multi-case chooser.
    // Link "Compare curves" to that visible selector rather than a distant
    // case manager at the bottom of the imported-data sidebar.
    const loaded=document.getElementById('dataCompareExisting');
    if(loaded&&!loaded.classList.contains('hidden')&&
      loaded.querySelectorAll('[data-compare-case]').length>1){
      loaded.scrollIntoView?.({block:'nearest',behavior:'smooth'});
      return
    }
    const card=document.getElementById('flDataComparisonCard');
    if(!card)return;
    window.FoamLensSidebarSections?.sbSetCollapsed?.(card,false);
    card.scrollIntoView?.({block:'nearest',behavior:'smooth'})
  })
}
function flRibbonField(fn,tabKey){
  flRibbonSelectTab(tabKey||'field');try{setAppMode('field')}catch(e){console.error(e);return}requestAnimationFrame(()=>{try{fn&&fn()}catch(e){console.error(e)}})
}
// Open the source-owned scientific exporter; Ribbon access never downloads
// automatically or changes original CFD values, clocks, cameras or overlays.
function flRibbonOpenScientificFrames(targetId){
  flRibbonField(()=>{
    return window.FoamLensAnimationExport?.openDialog?.(targetId)===true
  },'export')
}
function flRibbonToggleCheck(id){
  const el=document.getElementById(id);if(!el)return false;el.checked=!el.checked;el.dispatchEvent(new Event('change',{bubbles:true}));return true
}
// A Ribbon click emits a synthetic checkbox event, so the workspace's
// isTrusted mouse-change fallback does not see it. Route intent explicitly
// through the SINGLE Field A/B lifecycle, including the disable transition.
function flRibbonToggleFieldComparison(){
  const checkbox=document.getElementById('fcEnabled');
  const owner=window.FoamLensFieldWorkspace;
  if(!checkbox||!owner)return false;
  if(!checkbox.checked)owner.requestCompare?.();
  if(!flRibbonToggleCheck('fcEnabled'))return false;
  if(checkbox.checked){
    owner.setInspector?.(true);
    const panel=document.getElementById('fcPanel');
    if(panel)panel.open=true
  }else owner.disableCompare?.();
  return true
}
// The visible +Add button, original case initialization, slot limit and
// C/D selectors are owned by fwAdd3DView. Do not invoke fcExtraAdd directly
// from the Ribbon: it can reserve C while comparison B is still disabled.
function flRibbonAddFieldView(){
  const owner=window.FoamLensFieldWorkspace;
  if(typeof owner?.add3DView!=='function')return false;
  owner.add3DView();return true
}
function flRibbonSetLayout(value){
  flRibbonField(()=>window.FoamLensFieldWorkspace?.setView?.(value),'field')
}
function flRibbonContextNeeded(){
  if(typeof activeAppMode==='string'&&activeAppMode==='analysis')return true;
  if(typeof activeAppMode==='string'&&activeAppMode==='data')return typeof currentDataView==='string'&&currentDataView!=='catalog';
  if(typeof activeAppMode==='string'&&activeAppMode==='field')return false; // 2D scope lives in Data
  return false
}
function flRibbonUpdateContextVisibility(){
  const host=document.getElementById('flRibbonContextHost');if(!host)return;
  host.classList.toggle('hidden',!flRibbonContextNeeded())
}
// Camera commands are permanent in Field 3D, contextual groups are independent.
function flRibbonFieldShelfState(show3D,selected){
  return {hidden:!show3D,camera:!!show3D,inspect:!!show3D&&selected==='inspect',compare:!!show3D&&selected==='compare'}
}
function flRibbonUpdateFieldScope(){
  const state=window.FoamLensFieldWorkspace?.getState?.()||{},view=state.view||'3d',show3D=state.layout!=='plot'&&(view==='3d'||view==='split');
  const subTabs=document.getElementById('flFieldContextTabs'),shelf=document.getElementById('flFieldContextShelf');
  subTabs?.classList.toggle('flScopeHidden',!show3D);
  const selected=subTabs?.querySelector('button.active')?.dataset.flSubbar||null,scope=flRibbonFieldShelfState(show3D,selected);
  shelf?.classList.toggle('hidden',scope.hidden);shelf?.classList.toggle('flCameraToolsActive',scope.camera);
  if(!show3D)subTabs?.querySelectorAll('button').forEach(el=>{el.classList.remove('active');el.setAttribute('aria-expanded','false')});
  for(const key of ['camera','inspect','compare'])shelf?.querySelector('[data-fl-shelf-group="'+key+'"]')?.classList.toggle('flSubbarActive',scope[key]);
  const ids=['flRaProbe','flRaProfileLine','flRaSlice','flRaVectors','flRaStreamlines',
    'flRaCompare3D','flRaCompareAddView','flRaCompareConfig','flRaSwapAB','flRaCopyAToB','flRaCompareDifference',
    'flRaLinkCameras','flRaResyncCameras','flRaVisualSync','flRaFitAll','flRaResetCamera','flRaPhotoHd','flRaFieldVideo',
    'flRaCameraIso','flRaCameraFront','flRaCameraBack','flRaCameraLeft','flRaCameraRight','flRaCameraTop','flRaCameraBottom',
    'flRaQuickIso','flRaQuickFront','flRaQuickBack','flRaQuickLeft','flRaQuickRight','flRaQuickTop','flRaQuickBottom'];
  for(const id of ids)document.getElementById(id)?.classList.toggle('flScopeHidden',!show3D);
  flRibbonMountFieldOptions();
  document.getElementById('flRibbonFieldOptionsGroup')?.classList.add('flScopeHidden');
  document.querySelectorAll('#flRibbonPanel-field .flRibbonGroup, #flFieldContextShelf .flRibbonGroup').forEach(group=>{
    const actions=[...group.querySelectorAll('.flRibbonAction')];
    group.classList.toggle('flScopeHidden',actions.length>0&&actions.every(a=>a.classList.contains('flScopeHidden')))
  })
}
function flRibbonAnalysis(name,tabKey){
  flRibbonSelectTab(tabKey||'analysis');try{setAppMode('analysis')}catch{};requestAnimationFrame(()=>document.querySelector('.analysisSubBtn[data-analysis="'+name+'"]')?.click())
}
function flRibbonPlaceCachePopover(){
  const advanced=document.getElementById('flRibbonCacheAdvanced'),trigger=advanced?.querySelector('summary');
  if(!advanced?.open||!trigger)return;
  const r=trigger.getBoundingClientRect(),width=Math.min(252,Math.max(200,window.innerWidth-24));
  advanced.style.setProperty('--flCacheLeft',Math.max(12,Math.min(r.left,window.innerWidth-width-12))+'px');
  advanced.style.setProperty('--flCacheTop',Math.min(r.bottom+8,Math.max(12,window.innerHeight-130))+'px');
}
function flRibbonMountFieldTimeTransport(){
  const panel=document.getElementById('flRibbonPanel-field'),transport=document.getElementById('fwTimeTransport');
  if(!panel||!transport)return false;
  let group=document.getElementById('flRibbonTimeGroup');
  if(!group){
    group=document.createElement('div');group.id='flRibbonTimeGroup';group.className='flRibbonGroup flRibbonTimeGroup';
    group.innerHTML='<div class="flRibbonGroupTitle" data-ri-en="Physical time" data-ri-es="Tiempo físico">Physical time</div><div class="flRibbonActions" id="flRibbonTimeHost"></div>';
    panel.appendChild(group)
  }
  const host=document.getElementById('flRibbonTimeHost');if(host&&transport.parentElement!==host)host.appendChild(transport);
  transport.classList.add('flRibbonTimeTransport');
  const cache=document.getElementById('fvCacheLimit'),cacheField=cache?.closest?.('.field'),cacheReadout=document.getElementById('fvCacheReadout');
  if(host&&cacheField){
    let advanced=document.getElementById('flRibbonCacheAdvanced');
    if(!advanced){
      advanced=document.createElement('details');advanced.className='flRibbonCacheAdvanced';advanced.id='flRibbonCacheAdvanced';
      advanced.innerHTML='<summary data-ri-en="Cache settings" data-ri-es="Opciones de caché" title="Frame cache settings" aria-label="Frame cache settings">Cache</summary><div class="flRibbonCachePopover" role="group" aria-label="Frame cache size"></div>';host.appendChild(advanced);
      advanced.addEventListener('toggle',()=>{if(advanced.open)flRibbonPlaceCachePopover()});
      window.addEventListener('resize',flRibbonPlaceCachePopover);
      document.addEventListener('keydown',e=>{if(e.key==='Escape')advanced.open=false});
      document.addEventListener('pointerdown',e=>{if(advanced.open&&!advanced.contains(e.target))advanced.open=false},true);
    }
    const popup=advanced.querySelector('.flRibbonCachePopover');
    cacheField.classList.add('flRibbonCacheField');if(cacheField.parentElement!==popup)popup.appendChild(cacheField);
    if(cacheReadout){cacheReadout.classList.add('flRibbonCacheReadout');if(cacheReadout.parentElement!==popup)popup.appendChild(cacheReadout)}
  }
  return true
}
function flRibbonMountFieldOptions(){
  const panel=document.getElementById('flRibbonPanel-field'),chooser=document.getElementById('fwSplitChooser');if(!panel||!chooser)return false;
  let group=document.getElementById('flRibbonFieldOptionsGroup');
  if(!group){
    group=document.createElement('div');group.id='flRibbonFieldOptionsGroup';group.className='flRibbonGroup flRibbonFieldOptionsGroup';
    group.innerHTML='<div class="flRibbonGroupTitle" data-ri-en="View options" data-ri-es="Opciones de vista">View options</div><div class="flRibbonActions" id="flRibbonFieldOptionsHost"></div>';
    panel.appendChild(group)
  }
  const host=document.getElementById('flRibbonFieldOptionsHost');if(host&&chooser.parentElement!==host)host.appendChild(chooser);
  return true
}
function flRibbonClarifyDifferenceLabels(){
  const es=document.getElementById('language')?.value==='es';
  const labels=[
    ['differenceTitle','2D Curve Difference','Diferencia de curvas 2D'],
    ['createDifference','Create 2D Δ curve','Crear curva Δ 2D']
  ];
  for(const [id,en,esText] of labels){
    const el=document.getElementById(id);if(!el)continue;
    el.dataset.flEn=en;el.dataset.flEs=esText;el.textContent=es?esText:en
  }
}
function flRibbonApplyLanguage(){
  const es=document.getElementById('language')?.value==='es';
  document.querySelectorAll('#flRibbon [data-ri-en]').forEach(el=>{
    const value=es?el.dataset.riEs:el.dataset.riEn;if(!value)return;
    if(el.classList.contains('flRibbonAction')){const label=el.querySelector('.flRibbonLabel');if(label)label.textContent=value;const direction=flRibbonCameraDirection(el.id),accessible=direction?direction[es?1:0]:value;el.title=accessible;el.setAttribute('aria-label',accessible)}
    else if(el.classList.contains('flRibbonTab')){const label=el.querySelector('span');if(label)label.textContent=value}
    else el.textContent=value;
  });
  flRibbonClarifyDifferenceLabels()
}
function flRibbonSyncStates(){
  const map=[
    ['flRaProbe',document.getElementById('fvProbeMode')?.getAttribute('aria-pressed')==='true'],
    ['flRaSlice',!!document.getElementById('fvSlice')?.checked],
    ['flRaVectors',!!document.getElementById('fvVectors')?.checked],
    ['flRaStreamlines',!!document.getElementById('fvStreamlines')?.checked],
    ['flRaCompare3D',!!document.getElementById('fcEnabled')?.checked],
    ['flRaProfileLine',!!window.FoamLensFieldWorkspace?.get3DProfile?.().enabled],
    ['flRaLinkCameras',document.getElementById('fcLinkCameras')?.checked!==false],
    ['flRaVisualSync',document.getElementById('fcSyncVisuals')?.checked!==false]
  ];
  for(const [id,on] of map)document.getElementById(id)?.classList.toggle('active',!!on);
  const dataView=typeof currentDataView==='string'?currentDataView:'timeseries';
  for(const [id,view] of [['flRaCatalog','catalog'],['flRaDataProfiles','profile'],['flRaDataTimeSeries','timeseries'],['flRaDataLogs','log']])
    document.getElementById(id)?.classList.toggle('active',document.body.classList.contains('appMode-data')&&dataView===view)
}
function flRibbonBind(id,fn){
  document.getElementById(id)?.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();fn();setTimeout(flRibbonSyncStates,0)})
}
// Camera lives in a horizontally scrollable Ribbon shelf, not inside the 3D
// canvas. When compact, show the real control group after the user opens Camera;
// otherwise the control group can remain entirely beyond the shelf's right edge.
function flRibbonRevealCameraTools(shelf){
  const tools=shelf?.querySelector('.flRibbonCameraTools');
  if(!tools)return false;
  const host=shelf.getBoundingClientRect(),dock=tools.getBoundingClientRect();
  if(!(host.width>0&&dock.width>0))return false;
  // Keep the beginning of the toolbar reachable after any window resize.
  // A fully visible toolbar needs no movement; a wider one is left-aligned
  // within its independently scrollable shelf instead of covering the canvas.
  const left=dock.left-host.left,right=dock.right-host.right;
  if(left<0||right>0)shelf.scrollLeft+=left;
  return true
}
function flRibbonFieldSubbars(){
  const panel=document.getElementById('flRibbonPanel-field');if(!panel||document.getElementById('flFieldContextTabs'))return false;
  const targets={inspect:'flRaProbe',compare:'flRaCompare3D',camera:'flRaLinkCameras'};
  const shelf=document.createElement('div');shelf.id='flFieldContextShelf';shelf.className='flFieldContextShelf hidden';
  const groups={};
  for(const [key,id] of Object.entries(targets)){
    const group=document.getElementById(id)?.closest('.flRibbonGroup');if(!group)return false;
    groups[key]=group;group.dataset.flShelfGroup=key;shelf.appendChild(group)
  }
  const tabs=document.createElement('div');tabs.id='flFieldContextTabs';tabs.className='flFieldContextTabs';
  for(const [key,en,es] of [['inspect','Inspect','Inspeccionar'],['compare','Compare','Comparar'],['camera','Camera','Cámara']]){
    const button=document.createElement('button');button.type='button';button.className='flFieldContextTab';
    button.dataset.flSubbar=key;button.dataset.riEn=en;button.dataset.riEs=es;button.textContent=en;
    button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','flFieldContextShelf');
    button.addEventListener('click',()=>{
      const enabled=!button.classList.contains('active');
      const scope=flRibbonFieldShelfState(true,enabled?key:null);
      shelf.classList.toggle('flCameraToolsActive',scope.camera);
      tabs.querySelectorAll('button').forEach(b=>{const yes=enabled&&b===button;b.classList.toggle('active',yes);b.setAttribute('aria-expanded',String(yes))});
      Object.entries(groups).forEach(([name,g])=>g.classList.toggle('flSubbarActive',scope[name]));
      shelf.classList.toggle('hidden',scope.hidden);
      if(enabled&&key==='camera')flRibbonRevealCameraTools(shelf)
    });tabs.appendChild(button)
  }
  panel.appendChild(tabs);document.getElementById('flRibbon')?.appendChild(shelf);
  const tools=document.querySelector('#fieldViewPanel .fvViewTools');if(tools){tools.classList.add('flRibbonCameraTools');shelf.appendChild(tools)}
  const inspectHost=groups.inspect?.querySelector('.flRibbonActions');
  const samples=document.getElementById('fw3DProfileSamples')?.closest('.fwCompact');
  const clear=document.getElementById('fwClear3DProfile');
  const profileStatus=document.getElementById('fw3DProfileStatus');
  if(inspectHost&&samples){samples.classList.add('flRibbonProfileSamples');inspectHost.appendChild(samples)}
  if(inspectHost&&clear)inspectHost.appendChild(clear);
  if(inspectHost&&profileStatus)inspectHost.appendChild(profileStatus);
  // Camera can stay expanded as Windows/WebView2 changes from wide to compact.
  // Reposition its own shelf on resize, without altering the 3D canvas or
  // forcing the user to close and re-open Camera.
  window.addEventListener('resize',()=>{
    const camera=tabs.querySelector('[data-fl-subbar="camera"]');
    if(camera?.classList.contains('active')&&!shelf.classList.contains('hidden'))
      flRibbonRevealCameraTools(shelf)
  });
  flRibbonUpdateFieldScope();return true
}
function flRibbonInstallChromeMeasurement(){
  // One immutable full-window command surface: sidebar resizing changes only
  // the content panel below, never toolbar width, font sizes or command layout.
  const app=document.getElementById('appShell'),ribbon=document.getElementById('flRibbon'),header=document.querySelector('.main>.top');
  if(!app||!ribbon||!header)return false;
  const measure=()=>{
    const headerHeight=Math.max(46,Math.ceil(header.getBoundingClientRect().height));
    const ribbonHeight=Math.max(65,Math.ceil(ribbon.getBoundingClientRect().height));
    app.style.setProperty('--flChromeTop',headerHeight+'px');
    app.style.setProperty('--flRibbonHeight',ribbonHeight+'px');
  };
  window.FoamLensRibbonMeasureChrome=measure;
  if(typeof ResizeObserver!=='undefined'){
    const watcher=new ResizeObserver(measure);watcher.observe(header);watcher.observe(ribbon);
    window.FoamLensRibbonChromeObserver=watcher;
  }
  measure();return true
}
function flRibbonInstall(){
  if(flRibbonState.installed||document.getElementById('flRibbon'))return true;
  const top=document.querySelector('.main > .top');if(!top)return false;
  top.insertAdjacentHTML('afterend',flRibbonBuild());
  const style=document.createElement('style');style.id='flRibbonStyles';style.textContent=flRibbonCss();document.head.appendChild(style);
  const context=document.getElementById('globalContextBar'),contextHost=document.getElementById('flRibbonContextHost');if(context&&contextHost)contextHost.appendChild(context);
  const trail=document.getElementById('contextTrail'),trailHost=document.getElementById('flRibbonTrailHost');if(trail&&trailHost)trailHost.appendChild(trail);
  const casePanel=document.getElementById('caseQuickPanel'),ribbon=document.getElementById('flRibbon');if(casePanel&&ribbon)ribbon.appendChild(casePanel);
  flRibbonMountFieldTimeTransport();
  flRibbonFieldSubbars();
  document.getElementById('modeField')?.remove();
  document.body.classList.add('flRibbonReady');flRibbonState.installed=true;
  flRibbonInstallChromeMeasurement();

  document.querySelectorAll('.flRibbonTab').forEach(b=>b.addEventListener('click',()=>{
    const key=b.dataset.ribbonTab||'home';flRibbonSelectTab(key);
    if(key==='home')try{setAppMode('workspace')}catch{}
    else if(key==='data')try{setAppMode('data')}catch{}
    else if(key==='field')try{setAppMode('field')}catch{}
    else if(key==='analysis')try{setAppMode('analysis')}catch{}
    window.FoamLensRibbonMeasureChrome?.();
    setTimeout(flRibbonUpdateContextVisibility,0)
  }));

  flRibbonBind('flRaOpenFiles',()=>flRibbonClick('addFiles'));
  flRibbonBind('flRaOpenFolder',()=>flRibbonClick('addFolder'));
  flRibbonBind('flRaSaveWorkspace',()=>flRibbonClick('saveWorkspaceTop'));
  flRibbonBind('flRaOpenWorkspace',()=>flRibbonClick('openWorkspaceTop'));
  flRibbonBind('flRaOverview',()=>flRibbonMode('workspace','home'));
  flRibbonBind('flRaCases',()=>flRibbonClick('caseQuickBtn'));
  flRibbonBind('flRaReview',()=>flRibbonMode('review','home'));
  flRibbonBind('flRaLive',()=>flRibbonMode('live','home'));

  flRibbonBind('flRaCatalog',()=>flRibbonOpenDataView('catalog'));
  flRibbonBind('flRaDataProfiles',()=>flRibbonOpenDataView('profile'));
  flRibbonBind('flRaDataTimeSeries',()=>flRibbonOpenDataView('timeseries'));
  flRibbonBind('flRaDataLogs',()=>flRibbonOpenDataView('log'));
  flRibbonBind('flRaDataCompare',()=>flRibbonOpenData2DCompare());
  flRibbonBind('flRaSelectAll',()=>flRibbonClick('selectAll'));
  flRibbonBind('flRaShowSeries',()=>flRibbonClick('showSeriesTop'));
  flRibbonBind('flRaClear',()=>flRibbonClick('clear'));

  flRibbonBind('flRaFieldWorkspace',()=>flRibbonSetLayout('3d'));
  flRibbonBind('flRaInspector',()=>flRibbonField(()=>window.FoamLensFieldWorkspace?.setInspector?.(true),'field'));
  flRibbonBind('flRaProbe',()=>flRibbonField(()=>flRibbonClick('fvProbeMode'),'field'));
  flRibbonBind('flRaProfileLine',()=>flRibbonField(()=>window.FoamLensFieldWorkspace?.toggle3DProfile?.(),'field'));
  flRibbonBind('flRaSlice',()=>flRibbonField(()=>flRibbonToggleCheck('fvSlice'),'field'));
  flRibbonBind('flRaVectors',()=>flRibbonField(()=>flRibbonToggleCheck('fvVectors'),'field'));
  flRibbonBind('flRaStreamlines',()=>flRibbonField(()=>flRibbonToggleCheck('fvStreamlines'),'field'));
  flRibbonBind('flRaLinkCameras',()=>flRibbonField(()=>flRibbonToggleCheck('fcLinkCameras'),'field'));
  flRibbonBind('flRaResyncCameras',()=>flRibbonField(()=>flRibbonClick('fcResyncCameras'),'field'));
  flRibbonBind('flRaVisualSync',()=>flRibbonField(()=>flRibbonToggleCheck('fcSyncVisuals'),'field'));
  flRibbonBind('flRaPhotoHd',()=>window.FoamLensMultiPanelExport?.openPhoto?.('A'));
  flRibbonBind('flRaFieldVideo',()=>window.FoamLensAnimationExport?.openDialog?.());
  flRibbonBind('flRaFitAll',()=>flRibbonField(()=>flRibbonClick('fcFitAll'),'field'));
  flRibbonBind('flRaResetCamera',()=>flRibbonField(()=>flRibbonClick('fvResetCamera'),'field'));
  for(const [id,preset] of [['flRaQuickIso','iso'],['flRaQuickFront','front'],['flRaQuickBack','back'],['flRaQuickLeft','left'],['flRaQuickRight','right'],['flRaQuickTop','top'],['flRaQuickBottom','bottom']])flRibbonBind(id,()=>flRibbonField(()=>document.querySelector('[data-fv-view="'+preset+'"]')?.click(),'field'));
  for(const [id,preset] of [['flRaCameraIso','iso'],['flRaCameraFront','front'],['flRaCameraBack','back'],['flRaCameraLeft','left'],['flRaCameraRight','right'],['flRaCameraTop','top'],['flRaCameraBottom','bottom']])flRibbonBind(id,()=>flRibbonField(()=>document.querySelector('[data-fv-view="'+preset+'"]')?.click(),'field'));

  flRibbonBind('flRaAnalysisGeneral',()=>{flRibbonMode('analysis','analysis');requestAnimationFrame(()=>flRibbonClick('generalAnalysisNav'))});
  flRibbonBind('flRaCoupling',()=>flRibbonAnalysis('coupling','analysis'));
  flRibbonBind('flRaFront',()=>flRibbonAnalysis('front','analysis'));
  flRibbonBind('flRaDifference',()=>flRibbonOpenData2DCompare());
  flRibbonBind('flRaMapping',()=>{flRibbonMode('analysis','analysis');requestAnimationFrame(()=>flRibbonClick('pmMappingNav'))});
  flRibbonBind('flRaPhaseMomentum',()=>{flRibbonMode('analysis','analysis');requestAnimationFrame(()=>flRibbonClick('pmPhaseNav'))});
  flRibbonBind('flRaAnalysisTimeResult',()=>flRibbonOpenDataView('timeseries'));
  flRibbonBind('flRaAnalysisProfileResult',()=>flRibbonOpenDataView('profile'));

  flRibbonBind('flRaCompare3D',()=>flRibbonField(flRibbonToggleFieldComparison,'field'));
  flRibbonBind('flRaCompareAddView',()=>flRibbonField(flRibbonAddFieldView,'field'));
  flRibbonBind('flRaCompareConfig',()=>flRibbonField(()=>{window.FoamLensFieldWorkspace?.setInspector?.(true);const p=document.getElementById('fcPanel');if(p)p.open=true},'field'));
  flRibbonBind('flRaSwapAB',()=>flRibbonField(()=>window.FoamLensFieldCompare?.swapPrimaryCompare?.(),'field'));
  flRibbonBind('flRaCopyAToB',()=>flRibbonField(()=>window.FoamLensFieldCompare?.copyPrimarySettingsToCompare?.(),'field'));
  flRibbonBind('flRaCompareDifference',()=>flRibbonField(()=>flRibbonToggleCheck('fcDifference'),'field'));

  flRibbonBind('flRaExportPng',()=>flRibbonClick('exportPng'));
  flRibbonBind('flRaExportSvg',()=>flRibbonClick('exportSvg'));
  flRibbonBind('flRaExportCsv',()=>flRibbonClick('exportCsv'));
  flRibbonBind('flRaExportThesis',()=>flRibbonClick('thesisFigureBtn'));
  flRibbonBind('flRaExportMulti',()=>window.FoamLensMultiPanelExport?.open?.());
  flRibbonBind('flRaExportFrames',()=>flRibbonOpenScientificFrames('fvVideoFrames'));
  flRibbonBind('flRaVerifyFrames',()=>window.FoamLensMultiPanelExport?.openScientificVerifier?.());
  flRibbonBind('flRaExportVideo',()=>flRibbonOpenScientificFrames('fvVideoStart'));

  flRibbonBind('flRaSidebar',()=>flRibbonClick('sidebarToggle'));
  flRibbonBind('flRaViewFit',()=>{if(document.body.classList.contains('appMode-field'))flRibbonField(()=>flRibbonClick('fvFitCamera'),'view');else flRibbonClick('zoomFit')});
  flRibbonBind('flRaPerformance',()=>flRibbonField(()=>{const p=document.getElementById('ppPanel');if(p){p.open=true;p.scrollIntoView({block:'nearest',behavior:'smooth'})}},'view'));
  flRibbonBind('flRaViewNames',()=>flRibbonField(()=>{const p=document.getElementById('uxViewNamesPanel');if(p){p.open=true;p.scrollIntoView({block:'nearest',behavior:'smooth'})}},'view'));
  flRibbonBind('flRaResetLayout',()=>flRibbonField(()=>window.FoamLensWorkspaceUx?.reset?.(),'view'));
  flRibbonBind('flRaHelp',()=>window.FoamLensContextHelp?.open?.(document.querySelector('.flRibbonTab.active')?.dataset.ribbonTab||'home'));
  flRibbonBind('flRaTheme',()=>{const s=document.getElementById('theme');if(!s)return;s.value=s.value==='dark'?'light':'dark';s.dispatchEvent(new Event('change',{bubbles:true}))});
  flRibbonBind('flRaLanguage',()=>{const s=document.getElementById('language');if(!s)return;s.value=s.value==='es'?'en':'es';s.dispatchEvent(new Event('change',{bubbles:true}));setTimeout(flRibbonApplyLanguage,0)});

  document.addEventListener('click',e=>{
    const id=e.target?.closest?.('[id]')?.id||'';
    const modeMap={modeWorkspace:'home',modeData:'data',modeAnalysis:'analysis',modeReview:'home',modeLive:'home'};
    if(modeMap[id])flRibbonSelectTab(modeMap[id]);
    setTimeout(flRibbonSyncStates,0)
  },true);
  document.addEventListener('change',()=>setTimeout(()=>{flRibbonSyncStates();flRibbonUpdateContextVisibility()},0),true);
  document.addEventListener('foamlens-field-view-change',()=>{flRibbonMountFieldTimeTransport();flRibbonUpdateContextVisibility();flRibbonUpdateFieldScope()});
  document.addEventListener('foamlens-language-change',flRibbonApplyLanguage);
  document.getElementById('language')?.addEventListener('change',flRibbonApplyLanguage);
  flRibbonApplyLanguage();flRibbonSyncStates();flRibbonSelectTab('home');flRibbonUpdateContextVisibility();flRibbonUpdateFieldScope();
  window.FoamLensRibbon={selectTab:flRibbonSelectTab,sync:flRibbonSyncStates,updateContext:flRibbonUpdateContextVisibility,updateFieldScope:flRibbonUpdateFieldScope,mountTimeTransport:flRibbonMountFieldTimeTransport,mountFieldOptions:flRibbonMountFieldOptions,isInstalled:()=>flRibbonState.installed};
  return true
}
flRibbonInstall();
