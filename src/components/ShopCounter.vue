<template>
  <!-- The shop counter, all the way across the screen. Customers come and go behind it. -->
  <div class="counter">
    <div class="counter-top" aria-hidden="true"></div>
    <div class="counter-front" aria-hidden="true"></div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

/* --counter-height comes from GameScreen. */
.counter {
  @apply pointer-events-none absolute inset-x-0 bottom-0 flex flex-col;
  height: var(--counter-height);
}
/* Runs off both sides of the screen, so its rounded ends never show. */
.counter-top {
  @apply -mx-4 shrink-0 border-4 border-shop-border bg-shop-counter-top;
  height: 1.4rem;
  box-shadow: inset 0 -4px 0 #ecc9e0;
}
.counter-front {
  @apply flex-1 bg-shop-counter;
  background-image: repeating-linear-gradient(90deg, transparent 0 6rem, rgba(89, 45, 61, 0.12) 6rem calc(6rem + 3px));
  /* The shadow the counter top casts. */
  box-shadow: inset 0 6px 0 var(--color-shop-counter-shade);
}

</style>
