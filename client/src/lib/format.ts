export function money(value:number,currency="BDT"){return new Intl.NumberFormat("en-BD",{style:"currency",currency,maximumFractionDigits:0}).format(value||0);}
