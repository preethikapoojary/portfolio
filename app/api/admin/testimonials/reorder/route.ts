import { handleAdminReorder } from "@/lib/crudHandler";

export async function PATCH(req: Request) {
  return handleAdminReorder(req, {
    table: "testimonials",
    resourceName: "Testimonial",
  });
}
