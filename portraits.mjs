export function approvedPortrait(record){
 return Boolean(record?.status==='approved'&&record.rights?.status==='approved'&&record.rights?.sourceUrl?.startsWith('https://')&&record.rights?.permission&&record.rights?.checkedOn&&/^assets\/portraits\/[a-z0-9-]+\.(webp|png|jpg)$/.test(record.path??''));
}
