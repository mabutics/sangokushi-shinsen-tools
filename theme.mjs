if(globalThis.document?.documentElement){
 let preference=null;try{preference=globalThis.localStorage?.getItem('shinsen-theme');}catch{}
 document.documentElement.dataset.theme=['light','dark'].includes(preference)?preference:(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');
}
