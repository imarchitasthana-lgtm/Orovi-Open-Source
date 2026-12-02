import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Card compound shim — used only by the Automation pillar so we can
 * write `Card.Header`, `Card.Title`, `Card.Description`,
 * `Card.Content`, `Card.Footer`, and `Card.Action` against the
 * design-system's flat exports. When the design-system ships a
 * compound API natively, this shim collapses to one line.
 */
const CardWithParts = Object.assign(Card, {
  Action: CardAction,
  Content: CardContent,
  Description: CardDescription,
  Footer: CardFooter,
  Header: CardHeader,
  Title: CardTitle,
});

export default CardWithParts;
