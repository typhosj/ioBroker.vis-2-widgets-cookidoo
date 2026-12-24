![Logo](admin/vis-2-widgets-cookidoo.png)

# ioBroker.vis-2-widgets-cookidoo

> **This adapter is no longer maintained.** The widgets are part of
> [ioBroker.cookidoo](https://github.com/typhosj/ioBroker.cookidoo) since version 0.4.0. Its README describes
> [how to switch existing views](https://github.com/typhosj/ioBroker.cookidoo#switching-from-vis-2-widgets-cookidoo).
> Please report problems [there](https://github.com/typhosj/ioBroker.cookidoo/issues).

Four widgets for vis-2 that show the data of the [cookidoo](https://github.com/typhosj/ioBroker.cookidoo) adapter,
made for a tablet in the kitchen and usable on a phone. [Cookidoo](https://cookidoo.international) is the recipe service for the
Thermomix. The widgets load in vis-2 with React 18 as well as with React 19.

**This is an independent, unofficial open-source project. It is not affiliated with, endorsed, sponsored or supported by Vorwerk.** Vorwerk, Thermomix, Cookidoo and TM7 are trademarks of their respective owners. They are used here only to name the service and the appliances the widgets work with.

## Requirements

- vis-2
- The adapter cookidoo 0.3.0 or newer, with an instance that is logged in
- When vis-2 runs as a user who is not an administrator: the right `sendto` for the user group (in the admin under
  "Users", the group's permissions). The group `user` does not have it by default. Without it the
  widgets show the data, but search, ingredients and all commands answer with an error.

## Widgets

Every widget has the attribute "cookidoo instance", by default `cookidoo.0`. The colours follow the vis-2 theme, light
or dark. For a view with its own colours, set them in the group "Colours" of the widget: background, text, accent, buttons and text fields. Empty
colours are derived. The recipe dialog uses the colours and the font of the widget too. The layout follows the width of the widget: narrow widgets show one column.

- **Shopping list**: a tap ticks an item, ticked items move to the bottom or are hidden. New items can be
  added and items added by hand removed. Ingredients of a recipe can only be ticked, because Cookidoo offers no way
  to remove a single one. "Clear list" removes everything after a question; an attribute hides it.
- **Week plan**: the current week from Monday, plus the weeks ahead that the instance is set to read. A tap on a
  recipe opens it.
- **Recipes**: search, your own recipes, and your collections. The search starts while you type, from three characters
  on; before that it shows six suggestions from Cookidoo. Each tab can be switched off.
  In the collections tab you can create a collection, and rename or delete one of your own.
- **Cooking state**: recipe, step, remaining time, temperatures and message of a Thermomix TM7. An attribute hides
  the widget while nothing is cooking.

A tap on a recipe opens a dialog with picture, times and ingredients. From there you can plan it for a day, put its
ingredients on the shopping list (an attribute hides this) or open its page in Cookidoo (an attribute
hides the link, for example on a kiosk tablet). "Collections" shows your own collections with a tick where the
recipe is in: a tap adds or removes it, and a new collection takes the recipe at once. To move a recipe, tick the new
collection and untick the old one. This is for Cookidoo recipes only, not for your own. The preparation steps are not shown; they are on
the appliance and in Cookidoo.

When a widget says that an area is switched off, switch it on in the settings of the cookidoo instance.

## Cooking state: information only

The cooking state is for information only and may be late, missing or wrong. Do not rely on it for safety; the Thermomix
still needs your supervision as described in its manual. The adapter has not been tested with a real TM7 yet, see
its [README](https://github.com/typhosj/ioBroker.cookidoo#live-cooking-state-testers-wanted).

The remaining time is counted with the clock of the device that shows it. When that clock is wrong, so is the time.

## Pictures and internet access

The browser loads the recipe pictures from Vorwerk's image server, which sees the IP address of your device. No
other data goes there, and the widgets store no pictures.

A recipe without a picture, or whose picture cannot be loaded, gets a drawing instead. On a device without internet access
all recipes show the drawing and "Open in Cookidoo" leads nowhere; everything else works as long as the ioBroker host has
internet access.

## Changelog

<!--
    Placeholder for the next version (at the beginning of the line):
    ### **WORK IN PROGRESS**
-->

### **WORK IN PROGRESS**

- (typhosj) Recipes and week plan: new option to hide the link "Open in Cookidoo" in the recipe, for example on a kiosk tablet

### 0.2.0 (2026-12-23)

- (typhosj) Collections: add recipes to your own collections, remove or move them; create, rename and delete collections. Needs cookidoo 0.3.0

### 0.1.1 (2026-12-23)

- (typhosj) Initial release: shopping list, week plan, recipes and cooking state

[Older changelog entries](CHANGELOG_OLD.md)

## License

MIT License

Copyright (c) 2026 typhosj <typhosj@gmx.de>

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
