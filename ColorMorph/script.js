const button=document.getElementById("generate");
const cards=document.querySelectorAll(".color-card");

function randomColor(){
    return "#"+Math.floor(Math.random()*16777215).toString(16).padStart(6,"0");
}

function generatePalette(){
    const colors=[];

    cards.forEach(card=>{
        const color=randomColor();
        colors.push(color);
        card.style.backgroundColor=color;
        card.querySelector("span").textContent=color;
    });

    document.body.style.background=`linear-gradient(135deg,${colors.join(",")})`;
}

button.addEventListener("click",generatePalette);

cards.forEach(card=>{
    card.addEventListener("click",async()=>{
        const label=card.querySelector("span");
        const color=label.textContent;

        try{
            if(!navigator.clipboard?.writeText){
                throw new Error("Clipboard unavailable");
            }

            await navigator.clipboard.writeText(color);
            label.textContent="Copied!";
        }catch(error){
            label.textContent="Copy failed";
        }

        setTimeout(()=>{
            label.textContent=color;
        },1200);
    });
});
