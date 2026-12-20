#include <stdio.h>

int main()
{
    for (int i = 1; i <= 5; i++)
    {
        if (i == 3)
        {
            break;
        }
        printf("A%d\n", i);
    }

    int sum = 0;
    for (int i = 1; i <= 6; i++)
    {
        if (i % 2 != 0)
        {
            continue;
        }
        printf("B%d\n", i);
        sum += i;
    }
    printf("%d\n", sum);
    return 0;
}
