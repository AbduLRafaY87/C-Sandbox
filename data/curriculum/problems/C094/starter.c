#include <stdio.h>

int main()
{
    int total = 0;
    int marks[5];

    for (int i = 0; i <= 5; i++)
    {
        scanf("%d", &marks[i]);
    }
    for (int i = 0; i <= 5; i++)
    {
        printf("%d ", marks[i]);
        total += marks[i];
    }
    printf("\nTotal: %d\n", total);
    return 0;
}
