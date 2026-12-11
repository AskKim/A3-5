# ARBA Breeds and Varieties (seed data)

## PART 1 — FOR HUMANS

The breed and variety names the app suggests, copied from ARBA, so the breed box offers real
choices. You can still type any breed or variety you like. A "Broken" colour is offered as
`Broken <colour>`.

## PART 2 — FOR AI / DEVELOPERS

Source: ARBA *Standard of Perfection* 2026–2030 (53 rabbit breeds, 13 cavy breeds) and the
**January 2026 Official Breed ID Guide**, "Registration Variety" column.
<https://arba.net/product/standard-of-perfection> ·
<https://arba.net/wp-content/uploads/2026/02/BreedIDGuideUpdated-January2026.pdf>

Owner-approved on 2026-12-11 for the breed/variety suggestion lists. Fed to
`docs/plans/workorder-herd-hygiene-and-breeds.yaml` row 6. Keep the fields free-text: a breed or
variety that is not listed here must still save.

Rules that come with this data:

- "Broken" is a prefix, not a fixed entry. ARBA says register a broken animal as `Broken <color>`,
  so the editor offers `Broken <base>` for the base varieties of the chosen breed and still accepts
  a typed variety. Do not expand the broken combinations into the table.
- "Standard" means ARBA lists that breed as a single variety (the normal colour of the breed). Offer
  `Standard` as the only suggestion, and keep the box free-text.
- Tri-colour entries are written as ARBA writes them (`Black/Orange Tri-color`).

## Rabbits

American: Blue, White
American Fuzzy Lop: Chestnut, Chinchilla, Chocolate Agouti, Lynx, Opal, Squirrel, Fawn, Frosty, Orange, Black Pointed White, Blue Pointed White, Chocolate Pointed White, Lilac Pointed White, Black, Blue, Blue Eyed White, Chocolate, Lilac, Ruby Eyed White, Black Sable Point, Blue Sable Point, Chocolate Sable Point, Lilac Sable Point, Siamese Sable, Siamese Smoke Pearl, Black Tortoise Shell, Blue Tortoise Shell, Chocolate Tortoise Shell, Lilac Tortoise Shell, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter; plus Broken <color>
American Sable: Standard
English Angora: Black Pointed White, Blue Pointed White, Chocolate Pointed White, Lilac Pointed White, Blue Eyed White, Ruby Eyed White, Black Chinchilla, Blue Chinchilla, Chocolate Chinchilla, Lilac Chinchilla, Chestnut, Chocolate Agouti, Copper, Lynx, Opal, Cream, Fawn, Red, Black, Blue, Chocolate, Lilac, Sable Pearl, Black Pearl, Blue Pearl, Chocolate Pearl, Lilac Pearl, Sable, Seal, Smoke Pearl, Blue Tortoiseshell, Chocolate Tortoiseshell, Lilac Tortoiseshell, Tortoiseshell, Blue Steel, Chocolate Steel, Lilac Steel, Steel
French Angora: same as English Angora; plus Broken <color>
Satin Angora: same as English Angora; plus Broken <color>
Giant Angora: Chestnut, Ruby Eyed White
Argente Brun: Standard
Belgian Hare: Rufus, Black Tan, Blue Tan, Chocolate Tan, Lilac Tan
Beveren: Black, Blue, White
Blanc de Hotot: Standard
Blue Holicer: Standard
Britannia Petite: Black, Blue Eyed White, Chestnut Agouti, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Ruby Eyed White, Sable Marten, Siamese Sable, Black Tortoise Shell, Blue Tortoise Shell, Chocolate Tortoise Shell, Lilac Tortoise Shell; plus Broken <color>
Californian: Standard
Champagne d'Argent: Standard
Checkered Giant: Black, Blue
American Chinchilla: Standard
Giant Chinchilla: Standard
Standard Chinchilla: Standard
Cinnamon: Standard
Creme d'Argent: Standard
Czech Frosty: Standard
Dutch: Black, Blue, Chinchilla, Chocolate, Golden Yellow, Gray, Lilac, Steel, Tortoise
Dwarf Hotot: Black, Blue, Chocolate, Lilac
Dwarf Papillon: Black, Blue, Chocolate, Lilac, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise
English Spot: Black, Blue, Chocolate, Gold, Gray, Lilac, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise
Flemish Giant: Black, Blue, Fawn, Light Gray, Sandy, Steel Gray, White
Florida White: Standard
Harlequin: Black Japanese, Blue Japanese, Chocolate Japanese, Lilac Japanese, Black Magpie, Blue Magpie, Chocolate Magpie, Lilac Magpie
Havana: Black, Blue, Chocolate, Lilac, Broken Black, Broken Blue, Broken Chocolate, Broken Lilac
Himalayan: Black, Blue, Chocolate, Lilac
Holland Lop: Chestnut Agouti, Chocolate Agouti, Chinchilla, Chocolate Chinchilla, Lynx, Opal, Squirrel, Black/Orange Tri-color, Blue/Cream Tri-color, Chocolate/Orange Tri-color, Lilac/Cream Tri-color, Cream, Frosty, Orange, Red, Black Pointed White, Blue Pointed White, Chocolate Pointed White, Lilac Pointed White, Black, Blue, Chocolate, Lilac, Blue Eyed White, Ruby Eyed White, Black Sable Point, Blue Sable Point, Chocolate Sable Point, Lilac Sable Point, Siamese Sable, Seal, Smoke Pearl, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Gold Tipped Black Steel, Gold Tipped Blue Steel, Gold Tipped Chocolate Steel, Gold Tipped Lilac Steel, Silver Tipped Black Steel, Silver Tipped Blue Steel, Silver Tipped Chocolate Steel, Silver Tipped Lilac Steel; non-tri-colour brokens are Broken <color>
Jersey Wooly: Chestnut, Chinchilla, Opal, Squirrel, Orange, Black Pointed White, Blue Pointed White, Chocolate Pointed White, Lilac Pointed White, Black, Blue, Blue Eyed White, Chocolate, Lilac, Ruby Eyed White, Black Tortoise Shell, Blue Tortoise Shell, Chocolate Tortoise Shell, Lilac Tortoise Shell, Sable Point, Seal, Siamese Sable, Smoke Pearl, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Sable Marten, Black Silver Marten, Blue Silver Marten, Chocolate Silver Marten, Lilac Silver Marten, Smoke Pearl Marten; plus Broken <color>
Lilac: Standard
Lionhead: Black, Chocolate, Ruby Eyed White, Seal, Siamese Sable, Smoke Pearl, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise
English Lop: Black Chinchilla, Blue Chinchilla, Chocolate Chinchilla, Lilac Chinchilla, Sable Chinchilla, Smoke Pearl Chinchilla, Black Chestnut Agouti, Chocolate Chestnut Agouti, Lynx, Opal, Black/Orange Tri-color, Blue/Fawn Tri-color, Chocolate/Orange Tri-color, Lilac/Fawn Tri-color, Cream, Fawn, Orange, Red, Black, Blue, Chocolate, Lilac, Blue Eyed White, Ruby Eyed White, Sable, Black Sable Point, Blue Sable Point, Chocolate Sable Point, Lilac Sable Point, Seal, Smoke Pearl, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Black Frosted Pearl, Blue Frosted Pearl, Chocolate Frosted Pearl, Lilac Frosted Pearl, Black Silver (Fox), Blue Silver (Fox), Brown Silver (Fox), Fawn Silver (Fox), Gold Tipped Black Steel, Gold Tipped Blue Steel, Gold Tipped Chocolate Steel, Gold Tipped Lilac Steel, Gold Tipped Sable Steel, Gold Tipped Smoke Pearl Steel, Silver Tipped Black Steel, Silver Tipped Blue Steel, Silver Tipped Chocolate Steel, Silver Tipped Lilac Steel, Silver Tipped Sable Steel, Silver Tipped Smoke Pearl, Steel; non-tri-colour brokens are Broken <color>
French Lop: Black Chinchilla, Blue Chinchilla, Chocolate Chinchilla, Lilac Chinchilla, Sable Chinchilla, Smoke Pearl Chinchilla, Black Chestnut Agouti, Chocolate Chestnut Agouti, Lynx, Opal, Black/Orange Tri-color, Blue/Fawn Tri-color, Chocolate/Orange Tri-color, Lilac/Fawn Tri-color, Cream, Fawn, Orange, Red, Black, Blue, Chocolate, Lilac, Blue Eyed White, Ruby Eyed White, Sable, Black Sable Point, Blue Sable Point, Chocolate Sable Point, Lilac Sable Point, Seal, Smoke Pearl, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise, Black Frosted Pearl, Blue Frosted Pearl, Chocolate Frosted Pearl, Lilac Frosted Pearl, Black Silver (Fox), Blue Silver (Fox), Brown Silver (Fox), Fawn Silver (Fox), Gold Tipped Black Steel, Gold Tipped Blue Steel, Gold Tipped Chocolate Steel, Gold Tipped Lilac Steel, Gold Tipped Sable Steel, Gold Tipped Smoke Pearl Steel, Silver Tipped Black Steel, Silver Tipped Blue Steel, Silver Tipped Chocolate Steel, Silver Tipped Lilac Steel, Silver Tipped Sable Steel, Silver Tipped Smoke Pearl Steel; non-tri-colour brokens are Broken <color>
Mini Lop: same as French Lop
Mini Californian: Standard
Mini Rex: Black, Blue, Blue Eyed White, Chocolate, Lilac, White, Sable, Sable Point, Seal, Smoke Pearl, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise, Amber, Castor, Chinchilla, Lynx, Opal, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Sable Marten, Black Silver Marten, Blue Silver Marten, Chocolate Silver Marten, Lilac Silver Marten, Smoke Pearl Marten, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Red, Black/Orange Tri-color, Blue/Fawn Tri-color, Chocolate/Orange Tri-color, Lilac/Fawn Tri-color; non-tri-colour brokens are Broken <color>
Mini Satin: Black, Blue, Chinchilla, Chocolate, Chocolate Agouti, Copper, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Lilac, Lynx, Opal, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Red, Sable, Black Siamese, Blue Siamese, Chocolate Siamese, Lilac Siamese, Black Silver Marten, Blue Silver Marten, Chocolate Silver Marten, Lilac Silver Marten, Smoke Pearl, Squirrel, Black Tortoise, Blue Tortoise, Chocolate Tortoise, Lilac Tortoise, White; plus Broken <color>
Netherland Dwarf: Black, Blue, Chocolate, Lilac, Blue Eyed White, Ruby Eyed White, Black Sable Point, Blue Sable Point, Chocolate Sable Point, Lilac Sable Point, Siamese Sable, Siamese Smoke Pearl, Black Tortoise Shell, Blue Tortoise Shell, Chocolate Tortoise Shell, Lilac Tortoise Shell, Chestnut, Chinchilla, Chocolate Agouti, Lynx, Opal, Squirrel, Black Fox, Blue Fox, Chocolate Fox, Lilac Fox, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Sable Marten, Black Silver Marten, Blue Silver Marten, Chocolate Silver Marten, Lilac Silver Marten, Smoke Pearl Marten, Black Tan, Blue Tan, Chocolate Tan, Lilac Tan, Fawn, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Agouti Lutino, Orange Lutino, Orange, Gold Tipped Black Steel, Gold Tipped Blue Steel, Gold Tipped Chocolate Steel, Gold Tipped Lilac Steel, Silver Tipped Black Steel, Silver Tipped Blue Steel, Silver Tipped Chocolate Steel, Silver Tipped Lilac Steel; plus Broken <color>
New Zealand: Black, Blue, Red, White, Broken Black, Broken Blue, Broken Red
Palomino: Golden, Lynx
Polish: Black, Blue, Chocolate, Lilac, Blue Eyed White, Ruby Eyed White, Broken Black, Broken Blue, Broken Chocolate, Broken Lilac
Rex: Amber, Black, Blue, Black/Orange Tri-color, Blue/Fawn Tri-color, Chocolate/Orange Tri-color, Lilac/Fawn Tri-color, Castor, Chinchilla, Chocolate, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Lilac, Lynx, Opal, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Red, Sable, Seal, White; non-tri-colour brokens are Broken <color>
Rhinelander: Black, Blue
Satin: Black, Blue, Chinchilla, Chocolate, Copper, Black Himalayan, Blue Himalayan, Chocolate Himalayan, Lilac Himalayan, Lilac, Black Otter, Blue Otter, Chocolate Otter, Lilac Otter, Red, Black Siamese, Blue Siamese, Chocolate Siamese, Lilac Siamese, White; plus Broken <color>
Silver: Black, Brown, Fawn
Silver Fox: Black, Chocolate
Silver Marten: Black, Blue, Chocolate, Lilac, Sable
Tan: Black, Blue, Chocolate, Lilac
Thrianta: Standard

## Cavies

The guide gives showroom categories per breed and points most breeds at the American list for
registration varieties. Treat these as suggestions, not a closed set.

Abyssinian: Self, Agouti, Brindle, Roan, Ticked Solid, Marked, Tan Pattern, Cal Pattern
Abyssinian Satin: Self, Agouti, Brindle, Roan, Ticked Solid, Marked, Tan Pattern, Cal Pattern
American: Beige, Black, Blue, Chocolate, Cream, Gold, Lilac, Orange, Red, Slate, White, Brindle, Roan, Dilute Solid, Golden Solid, Silver Solid, Dilute Agouti, Golden Agouti, Silver Agouti, Broken Color, Dalmatian, Dutch, Himalayan, Tortoise Shell, Tortoise Shell and White, Marten, Otter, Tan, Cal Pattern
American Satin: Black, Cream, Orange, Red, White, Any Other Self, Agouti, Intermixed Solids, Ticked Solids, Broken Color and Tortoise Shell, Any Other Marked, Tan Pattern, Cal Pattern
Coronet: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
Peruvian: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
Peruvian Satin: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
Silkie: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
Silkie Satin: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
Teddy: Black, Red, Any Other Self, Agouti, Intermixed Solids, Ticked Solids, Broken Color, Tortoise Shell and White, Any Other Marked, Tan Pattern, Cal Pattern
Teddy Satin: Self, Agouti, Solid, Broken Color, Tortoise Shell and White, Any Other Marked, Tan Pattern, Cal Pattern
Texel: Self, Agouti, Broken Color, Tortoise Shell and White, Any Other Variety, Tan Pattern, Cal Pattern
White Crested: Black, Red, Any Other Self, Agouti, Brindle, Ticked Solid, Marked, Tan Pattern, Cal Pattern
