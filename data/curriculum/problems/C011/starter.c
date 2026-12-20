#include <stdio.h>

int main()
{
    int quantity;
    double price;

    scanf("%d %f", &quantity, &price);

    printf("Quantity: %f\n", quantity);
    printf("Price: %d\n", price);
    printf("Total: %d\n", quantity * price);
    return 0;
}
